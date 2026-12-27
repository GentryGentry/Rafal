import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, ChevronRight, CircleHelp, Search } from 'lucide-react'
import { ConfirmDialog, type Confirmation } from './components/ConfirmDialog'
import { NewCaseModal, type NewCaseInput } from './components/NewCaseModal'
import { EvaluationModal, InterventionModal, type InterventionPreset } from './components/InterventionForms'
import { FollowUpModal } from './components/FollowUpModal'
import { Sidebar } from './components/Sidebar'
import { MobileNav } from './components/MobileNav'
import { ReminderModal } from './components/ReminderModal'
import { StudentModal } from './components/StudentForms'
import { SearchDialog } from './components/SearchDialog'
import { HELP, INTERVENTION_AREA } from './areas'
import { filterCases, nextCaseId, recordFollowUp, sortCases, type SortKey } from './domain/cases'
import { GlassLayer } from './glass/GlassLayer'
import { formatFullDate, toIsoDate } from './domain/dates'
import { addEvaluation, interventionsForStudent, startIntervention } from './domain/interventions'
import { collectDated, linkLabel, type DatedItem } from './domain/reminders'
import { createSeedWorkspace } from './domain/seed'
import { loadWorkspace, parseBackup, saveWorkspace } from './domain/storage'
import { nextAlias, upsert } from './domain/students'
import { LOCAL_OWNERSHIP, type CaseItem, type FollowUp, type Goal, type Intervention, type IsoDate, type Measurement, type Reminder, type ReminderLink, type Status, type Student, type Workspace } from './domain/types'
import { clearDrafts } from './useDraft'
import { useRoute } from './useRoute'
import { AreaPage } from './views/AreaPage'
import { CalendarPage } from './views/CalendarPage'
import { CaseDetail } from './views/CaseDetail'
import { CasesPage } from './views/CasesPage'
import { Dashboard } from './views/Dashboard'
import { HelpPage } from './views/HelpPage'
import { InterventionDetail } from './views/InterventionDetail'
import { InterventionsPage } from './views/InterventionsPage'
import { StudentDetail } from './views/StudentDetail'
import { StudentsPage } from './views/StudentsPage'

/** Nytt ändringsdatum på en post som sparas. */
function touched<T extends { updatedAt: string }>(record: T): T {
  return { ...record, updatedAt: new Date().toISOString() }
}

export default function App() {
  const [workspace, setWorkspace] = useState<Workspace>(() => loadWorkspace())
  const { cases, students, goals, measurements, interventions, reminders } = workspace
  const { route, go, back } = useRoute()
  const { nav } = route
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status | 'Alla'>('Alla')
  const [sort, setSort] = useState<SortKey>('updated')
  const [newCase, setNewCase] = useState<{ studentId?: string } | null>(null)
  const [searching, setSearching] = useState(false)
  const [followUpId, setFollowUpId] = useState<string | null>(null)
  const [evaluateId, setEvaluateId] = useState<string | null>(null)
  const [showNewStudent, setShowNewStudent] = useState(false)
  const [newIntervention, setNewIntervention] = useState<InterventionPreset | null>(null)
  const [reminderDialog, setReminderDialog] = useState<{ reminder?: Reminder; date?: IsoDate } | null>(null)
  const [calendarDay, setCalendarDay] = useState(() => toIsoDate(new Date()))
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [sidebar, setSidebar] = useState(true)
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const exists = ({ kind, id }: ReminderLink) => ({ case: cases, student: students, intervention: interventions })[kind].some((x) => x.id === id)
  /** Öppnade poster ovanpå sidan i menyn, senast öppnad sist. Borttagna poster kan ligga kvar i historiken. */
  const trail = route.trail.filter(exists)
  const current = trail.at(-1)
  const previous = trail.at(-2)
  const activeCase = current?.kind === 'case' ? cases.find((c) => c.id === current.id) : undefined
  const activeStudent = current?.kind === 'student' ? students.find((s) => s.id === current.id) : undefined
  const activeIntervention = current?.kind === 'intervention' ? interventions.find((i) => i.id === current.id) : undefined
  const linkName = (link: ReminderLink) => linkLabel(link, workspace)
  const backLabel = previous ? linkName(previous) : nav.toLowerCase()
  const openCount = cases.filter((c) => c.status !== 'Avslutat').length
  const listed = useMemo(() => sortCases(filterCases(cases, { query, status }), sort), [cases, query, status, sort])
  const areaCases = useMemo(() => sortCases(filterCases(cases, { query: '', status: 'Alla', area: nav }), 'followUp'), [cases, nav])

  /** Med undo får man längre tid på sig, eftersom notisen då går att trycka på. */
  const notify = useCallback((text: string, undo?: () => void) => {
    window.clearTimeout(toastTimer.current)
    setToast({ text, undo })
    toastTimer.current = window.setTimeout(() => setToast(null), undo ? 8000 : 2600)
  }, [])

  useEffect(() => {
    if (!saveWorkspace(workspace)) notify('Ändringen kunde inte sparas i webbläsaren')
  }, [workspace, notify])

  function setCases(change: (prev: CaseItem[]) => CaseItem[]) {
    setWorkspace((prev) => ({ ...prev, cases: change(prev.cases) }))
  }

  useEffect(() => { document.title = nav === 'Översikt' ? 'DASH' : `${nav} · DASH` }, [nav])

  function navigate(label: string) { go({ nav: label, trail: [] }) }

  function showCases(filter: Status | 'Alla') { setQuery(''); setStatus(filter); navigate('Ärenden') }

  /** Öppnar en post. Är den redan öppen längre ned går vi tillbaka dit, så att man inte kan gå runt i cirkel. */
  function open(link: ReminderLink) {
    const at = trail.findIndex((l) => l.kind === link.kind && l.id === link.id)
    go({ nav, trail: at === -1 ? [...trail, link] : trail.slice(0, at + 1) })
  }
  const openCase = (id: string) => open({ kind: 'case', id })
  const openStudent = (id: string) => open({ kind: 'student', id })
  const openIntervention = (id: string) => open({ kind: 'intervention', id })

  function updateCase(id: string, patch: Partial<CaseItem>) {
    setCases((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c)))
  }

  const followUpCase = cases.find((c) => c.id === followUpId)
  const evaluated = interventions.find((i) => i.id === evaluateId)

  function saveFollowUp(before: CaseItem, input: FollowUp) {
    const put = (item: CaseItem) => setCases((prev) => prev.map((c) => (c.id === item.id ? item : c)))
    put(recordFollowUp(before, input))
    setFollowUpId(null)
    notify(input.outcome ? 'Uppföljningen sparades i anteckningarna' : before.followUpDate ? 'Uppföljningen flyttades' : 'Uppföljningen planerades', () => put(before))
  }

  function startFromOverview(id: string) {
    const before = interventions.find((i) => i.id === id)
    if (!before) return
    const put = (item: Intervention) => setWorkspace((prev) => ({ ...prev, interventions: upsert(prev.interventions, item) }))
    put(touched(startIntervention(before, toIsoDate(new Date()))))
    notify('Insatsen startade', () => put(before))
  }

  function saveStudent(student: Student) {
    setWorkspace((prev) => ({ ...prev, students: upsert(prev.students, touched(student)) }))
    notify('Elevprofilen sparades')
  }

  function saveGoal(goal: Goal) {
    setWorkspace((prev) => ({ ...prev, goals: upsert(prev.goals, touched(goal)) }))
    notify('Målet sparades')
  }

  function saveMeasurement(measurement: Measurement) {
    setWorkspace((prev) => ({ ...prev, measurements: upsert(prev.measurements, touched(measurement)) }))
    notify('Mättillfället sparades')
  }

  function deleteMeasurement({ id, date }: Measurement) {
    setConfirmation({
      title: 'Ta bort mättillfället?', text: `Mättillfället ${formatFullDate(date)} tas bort. Det går inte att ångra.`, action: 'Ta bort',
      onConfirm: () => {
        setWorkspace((prev) => ({ ...prev, measurements: prev.measurements.filter((m) => m.id !== id) }))
        notify('Mättillfället togs bort')
      },
    })
  }

  function saveIntervention(intervention: Intervention, message: string) {
    setWorkspace((prev) => ({ ...prev, interventions: upsert(prev.interventions, touched(intervention)) }))
    notify(message)
  }

  function deleteIntervention({ id, title }: Intervention) {
    setConfirmation({
      title: 'Ta bort insatsen?', text: `”${title}” tas bort med alla tillfällen och utvärderingar. Det går inte att ångra. Är insatsen klar, avsluta den i stället med en utvärdering.`, action: 'Ta bort',
      onConfirm: () => {
        setWorkspace((prev) => ({
          ...prev,
          interventions: prev.interventions.filter((i) => i.id !== id),
          reminders: prev.reminders.map((r) => (r.link?.kind === 'intervention' && r.link.id === id ? { ...r, link: null } : r)),
        }))
        back()
        notify('Insatsen togs bort')
      },
    })
  }

  /** Egna påminnelser öppnas för ändring, allt annat går till det datumet hör till. */
  function openItem({ ownId, link }: DatedItem) {
    const reminder = ownId ? reminders.find((r) => r.id === ownId) : undefined
    if (reminder) setReminderDialog({ reminder })
    else if (link) open(link)
  }

  function saveReminder(reminder: Reminder) {
    setWorkspace((prev) => ({ ...prev, reminders: upsert(prev.reminders, touched(reminder)) }))
    setReminderDialog(null)
    notify('Påminnelsen sparades')
  }

  function toggleReminder(id: string) {
    const done = !reminders.find((r) => r.id === id)?.done
    const set = (value: boolean) => setWorkspace((prev) => ({ ...prev, reminders: prev.reminders.map((r) => (r.id === id ? touched({ ...r, done: value }) : r)) }))
    set(done)
    notify(done ? 'Påminnelsen är klar' : 'Påminnelsen är aktiv igen', () => set(!done))
  }

  function deleteReminder({ id, title }: Reminder) {
    setReminderDialog(null)
    setConfirmation({
      title: 'Ta bort påminnelsen?', text: `”${title}” tas bort. Det går inte att ångra.`, action: 'Ta bort',
      onConfirm: () => {
        setWorkspace((prev) => ({ ...prev, reminders: prev.reminders.filter((r) => r.id !== id) }))
        notify('Påminnelsen togs bort')
      },
    })
  }

  function createCase(input: NewCaseInput) {
    const id = nextCaseId(cases)
    const item: CaseItem = {
      id, ...LOCAL_OWNERSHIP, ...input, status: 'Pågår', owner: 'Jag', updatedAt: new Date().toISOString(), next: 'Planera nästa steg', phase: 0,
      notes: '', questions: ['Vad är den aktuella frågeställningen?', 'Vad fungerar redan bra?', 'Vilket underlag behöver samlas in?'], questionsDone: [],
    }
    setCases((prev) => [item, ...prev]); setNewCase(null); openCase(id); notify('Ärendet skapades')
  }

  /** Byter ut allt innehåll. Utkast hör till det gamla och tas också bort. */
  function replaceWorkspace(next: Workspace, message: string) {
    setWorkspace(next)
    clearDrafts()
    navigate('Översikt')
    notify(message)
  }

  function resetDemo() {
    setConfirmation({
      title: 'Återställ exempeldata?', text: 'Allt innehåll ersätts med exempel. Det går inte att ångra, så spara en säkerhetskopia först om du vill behålla något.', action: 'Återställ',
      onConfirm: () => replaceWorkspace(createSeedWorkspace(), 'Exempeldata återställdes'),
    })
  }

  function clearAll() {
    setConfirmation({
      title: 'Ta bort allt innehåll?', text: 'Alla elever, ärenden, insatser och påminnelser tas bort. Det går inte att ångra, så spara en säkerhetskopia först om du vill behålla något.', action: 'Ta bort allt',
      onConfirm: () => replaceWorkspace({ cases: [], students: [], goals: [], measurements: [], interventions: [], reminders: [] }, 'Allt innehåll togs bort'),
    })
  }

  function importBackup(json: string) {
    const backup = parseBackup(json)
    if (!backup) { notify('Filen är inte en säkerhetskopia från DASH'); return }
    const { workspace: next, incomplete } = backup
    setConfirmation({
      title: 'Läs in säkerhetskopian?',
      text: `Den innehåller ${next.students.length} elever, ${next.cases.length} ärenden och ${next.interventions.length} insatser, och ersätter allt som finns i appen nu.${incomplete ? ' En del av filen gick inte att läsa och följer inte med.' : ''}`,
      action: 'Läs in',
      onConfirm: () => replaceWorkspace(next, 'Säkerhetskopian lästes in'),
    })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        // Aldrig ovanpå ett formulär som håller på att fyllas i.
        if (!document.querySelector('[role=dialog]')) setSearching(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const closeModal = useCallback(() => setNewCase(null), [])
  const closeSearch = useCallback(() => setSearching(false), [])
  const closeConfirmation = useCallback(() => setConfirmation(null), [])

  let page: React.ReactNode
  if (activeCase) {
    // key: ny komponentinstans per ärende, så att flikar och utkast inte läcker mellan ärenden.
    page = <CaseDetail key={activeCase.id} item={activeCase} students={students} interventions={interventions.filter((i) => i.caseId === activeCase.id)} backLabel={backLabel} onBack={back}
      onSelectIntervention={openIntervention} onNewIntervention={() => setNewIntervention({ caseId: activeCase.id, studentId: activeCase.studentId })} onUpdate={(p) => updateCase(activeCase.id, p)} onNotify={notify} />
  } else if (activeIntervention) {
    page = (
      <InterventionDetail key={activeIntervention.id} intervention={activeIntervention} students={students} goals={goals} measurements={measurements} cases={cases}
        backLabel={backLabel} onBack={back} onSelectStudent={openStudent} onSelectCase={openCase} onSave={saveIntervention} onDelete={deleteIntervention} />
    )
  } else if (activeStudent) {
    page = (
      <StudentDetail key={activeStudent.id} student={activeStudent} goals={goals.filter((g) => g.studentId === activeStudent.id)} measurements={measurements}
        cases={cases.filter((c) => c.studentId === activeStudent.id)} interventions={interventionsForStudent(activeStudent.id, interventions)} students={students}
        backLabel={backLabel} onBack={back} onSelectCase={openCase} onSelectIntervention={openIntervention} onNewIntervention={() => setNewIntervention({ studentId: activeStudent.id })} onNewCase={() => setNewCase({ studentId: activeStudent.id })}
        onSaveStudent={saveStudent} onSaveGoal={saveGoal} onSaveMeasurement={saveMeasurement} onDeleteMeasurement={deleteMeasurement} />
    )
  } else if (nav === 'Översikt') {
    page = <Dashboard workspace={workspace} onOpen={open} onOpenItem={openItem} onToggleReminder={toggleReminder} onNewReminder={() => setReminderDialog({})} onNew={() => setNewCase({})}
      onNewStudent={() => setShowNewStudent(true)} onNavigate={navigate} onShowCases={showCases} onFollowUp={setFollowUpId} onEvaluate={setEvaluateId} onStart={startFromOverview} />
  } else if (nav === 'Kalender') {
    page = <CalendarPage items={collectDated(workspace)} selected={calendarDay} onSelectDay={setCalendarDay} onOpenItem={openItem} onToggleReminder={toggleReminder} onNewReminder={(date) => setReminderDialog({ date })} />
  } else if (nav === 'Elever') {
    page = <StudentsPage students={students} goals={goals} measurements={measurements} onSelect={openStudent} onNew={() => setShowNewStudent(true)} />
  } else if (nav === 'Ärenden') {
    page = <CasesPage cases={listed} query={query} setQuery={setQuery} status={status} setStatus={setStatus} sort={sort} setSort={setSort} onSelect={openCase} onNew={() => setNewCase({})} />
  } else if (nav === HELP) {
    page = <HelpPage workspace={workspace} onImport={importBackup} onReset={resetDemo} onClear={clearAll} onNotify={notify} />
  } else if (nav === INTERVENTION_AREA) {
    page = <InterventionsPage interventions={interventions} students={students} cases={areaCases} onSelect={openIntervention} onSelectCase={openCase} onNew={() => setNewIntervention({})} />
  } else {
    page = <AreaPage name={nav} cases={areaCases} onSelect={openCase} onNew={() => setNewCase({})} />
  }

  return (
    <div className="app-shell">
      <Sidebar active={nav} open={sidebar} openCount={openCount} onToggle={() => setSidebar(!sidebar)} onNavigate={navigate} />
      <main className="main-area" tabIndex={-1}>
        <header className="topbar glass">
          <GlassLayer />
          <div className="breadcrumbs"><span>Arbetsrum</span><ChevronRight size={14} aria-hidden="true" /><b>{nav}</b>{current && <><ChevronRight size={14} aria-hidden="true" /><b>{linkName(current)}</b></>}</div>
          <div className="top-actions">
            <div className="demo-tag"><span aria-hidden="true" /> Demo med fiktiva data</div>
            <button className="icon-btn" aria-label="Sök" title="Sök (Ctrl K eller ⌘K)" onClick={() => setSearching(true)}><Search size={17} /></button>
            <button className="icon-btn" aria-label={HELP} title={HELP} onClick={() => navigate(HELP)}><CircleHelp size={17} /></button>
          </div>
        </header>
        <div className="content">{page}</div>
      </main>
      <MobileNav active={nav} onNavigate={navigate} />
      {searching && <SearchDialog workspace={workspace} onClose={closeSearch} onOpen={(link) => { setSearching(false); open(link) }} />}
      {newCase && <NewCaseModal students={students} defaultStudentId={newCase.studentId} defaultArea={nav} onClose={closeModal} onCreate={createCase} />}
      {followUpCase && <FollowUpModal key={followUpCase.id} item={followUpCase} onClose={() => setFollowUpId(null)} onSave={(f) => saveFollowUp(followUpCase, f)} />}
      {evaluated && <EvaluationModal intervention={evaluated} onClose={() => setEvaluateId(null)} onSave={(e, next) => { saveIntervention(addEvaluation(evaluated, e, next), e.decision === 'Avsluta' ? 'Insatsen avslutades' : 'Utvärderingen sparades'); setEvaluateId(null) }} />}
      {showNewStudent && <StudentModal suggestedAlias={nextAlias(students)} onClose={() => setShowNewStudent(false)} onSave={(s) => { saveStudent(s); setShowNewStudent(false); openStudent(s.id) }} />}
      {newIntervention && <InterventionModal preset={newIntervention} students={students} goals={goals} cases={cases} onClose={() => setNewIntervention(null)} onSave={(i) => { saveIntervention(i, 'Insatsen planerades'); setNewIntervention(null); openIntervention(i.id) }} />}
      {reminderDialog && <ReminderModal {...reminderDialog} workspace={workspace} onClose={() => setReminderDialog(null)} onSave={saveReminder} onDelete={deleteReminder} onOpenLink={(link) => { setReminderDialog(null); open(link) }} />}
      {confirmation && <ConfirmDialog {...confirmation} onClose={closeConfirmation} />}
      {toast && <div className="toast glass" role="status"><GlassLayer /><CheckCircle2 size={16} aria-hidden="true" />{toast.text}{toast.undo && <button onClick={() => { toast.undo?.(); setToast(null) }}>Ångra</button>}</div>}
    </div>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, ChevronRight, CircleHelp, RotateCcw } from 'lucide-react'
import { ConfirmDialog, type Confirmation } from './components/ConfirmDialog'
import { NewCaseModal, type NewCaseInput } from './components/NewCaseModal'
import { InterventionModal, type InterventionPreset } from './components/InterventionForms'
import { Sidebar } from './components/Sidebar'
import { MobileNav } from './components/MobileNav'
import { ReminderModal } from './components/ReminderModal'
import { StudentModal } from './components/StudentForms'
import { INTERVENTION_AREA } from './areas'
import { filterCases, nextCaseId, sortCases, type SortKey } from './domain/cases'
import { GlassLayer } from './glass/GlassLayer'
import { formatFullDate, toIsoDate } from './domain/dates'
import { interventionsForStudent } from './domain/interventions'
import { collectDated, linkLabel, type DatedItem } from './domain/reminders'
import { createSeedWorkspace } from './domain/seed'
import { loadWorkspace, saveWorkspace } from './domain/storage'
import { nextAlias, upsert } from './domain/students'
import { LOCAL_OWNERSHIP, type CaseItem, type Goal, type Intervention, type IsoDate, type Measurement, type Reminder, type ReminderLink, type Status, type Student, type Workspace } from './domain/types'
import { AreaPage } from './views/AreaPage'
import { CalendarPage } from './views/CalendarPage'
import { CaseDetail } from './views/CaseDetail'
import { CasesPage } from './views/CasesPage'
import { Dashboard } from './views/Dashboard'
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
  const [nav, setNav] = useState('Översikt')
  /** Öppnade poster ovanpå sidan i menyn, senast öppnad sist. Tillbaka stänger den sista. */
  const [trail, setTrail] = useState<ReminderLink[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status | 'Alla'>('Alla')
  const [sort, setSort] = useState<SortKey>('updated')
  const [showNew, setShowNew] = useState(false)
  const [showNewStudent, setShowNewStudent] = useState(false)
  const [newIntervention, setNewIntervention] = useState<InterventionPreset | null>(null)
  const [reminderDialog, setReminderDialog] = useState<{ reminder?: Reminder; date?: IsoDate } | null>(null)
  const [calendarDay, setCalendarDay] = useState(() => toIsoDate(new Date()))
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [sidebar, setSidebar] = useState(true)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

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

  const notify = useCallback((message: string) => {
    window.clearTimeout(toastTimer.current)
    setToast(message)
    toastTimer.current = window.setTimeout(() => setToast(''), 2600)
  }, [])

  useEffect(() => {
    if (!saveWorkspace(workspace)) notify('Ändringen kunde inte sparas i webbläsaren')
  }, [workspace, notify])

  function setCases(change: (prev: CaseItem[]) => CaseItem[]) {
    setWorkspace((prev) => ({ ...prev, cases: change(prev.cases) }))
  }

  function navigate(label: string) { setNav(label); setTrail([]) }

  function back() { setTrail((prev) => prev.slice(0, -1)) }

  /** Öppnar en post. Är den redan öppen längre ned går vi tillbaka dit, så att man inte kan gå runt i cirkel. */
  function open(link: ReminderLink) {
    setTrail((prev) => {
      const at = prev.findIndex((l) => l.kind === link.kind && l.id === link.id)
      return at === -1 ? [...prev, link] : prev.slice(0, at + 1)
    })
  }
  const openCase = (id: string) => open({ kind: 'case', id })
  const openStudent = (id: string) => open({ kind: 'student', id })
  const openIntervention = (id: string) => open({ kind: 'intervention', id })

  function updateCase(id: string, patch: Partial<CaseItem>) {
    setCases((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c)))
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
        setTrail((prev) => prev.filter((l) => l.kind !== 'intervention' || l.id !== id))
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
    setWorkspace((prev) => ({ ...prev, reminders: prev.reminders.map((r) => (r.id === id ? touched({ ...r, done }) : r)) }))
    notify(done ? 'Påminnelsen är klar' : 'Påminnelsen är aktiv igen')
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
      id, ...LOCAL_OWNERSHIP, studentId: null, ...input, status: 'Pågår', owner: 'Jag', updatedAt: new Date().toISOString(), next: 'Planera nästa steg', phase: 0,
      notes: '', questions: ['Vad är den aktuella frågeställningen?', 'Vad fungerar redan bra?', 'Vilket underlag behöver samlas in?'],
    }
    setCases((prev) => [item, ...prev]); setShowNew(false); openCase(id); notify('Ärendet skapades')
  }

  function resetDemo() {
    setConfirmation({
      title: 'Återställ exempeldata?', text: 'Allt innehåll ersätts med exempel. Dina ändringar försvinner.', action: 'Återställ',
      onConfirm: () => { setWorkspace(createSeedWorkspace()); setTrail([]); notify('Exempeldata återställdes') },
    })
  }

  const closeModal = useCallback(() => setShowNew(false), [])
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
        backLabel={backLabel} onBack={back} onSelectCase={openCase} onSelectIntervention={openIntervention} onNewIntervention={() => setNewIntervention({ studentId: activeStudent.id })}
        onSaveStudent={saveStudent} onSaveGoal={saveGoal} onSaveMeasurement={saveMeasurement} onDeleteMeasurement={deleteMeasurement} />
    )
  } else if (nav === 'Översikt') {
    page = <Dashboard workspace={workspace} onOpen={open} onOpenItem={openItem} onToggleReminder={toggleReminder} onNewReminder={() => setReminderDialog({})} onNew={() => setShowNew(true)} onNavigate={navigate} />
  } else if (nav === 'Kalender') {
    page = <CalendarPage items={collectDated(workspace)} selected={calendarDay} onSelectDay={setCalendarDay} onOpenItem={openItem} onToggleReminder={toggleReminder} onNewReminder={(date) => setReminderDialog({ date })} />
  } else if (nav === 'Elever') {
    page = <StudentsPage students={students} goals={goals} measurements={measurements} onSelect={openStudent} onNew={() => setShowNewStudent(true)} />
  } else if (nav === 'Ärenden') {
    page = <CasesPage cases={listed} query={query} setQuery={setQuery} status={status} setStatus={setStatus} sort={sort} setSort={setSort} onSelect={openCase} onNew={() => setShowNew(true)} />
  } else if (nav === INTERVENTION_AREA) {
    page = <InterventionsPage interventions={interventions} students={students} cases={areaCases} onSelect={openIntervention} onSelectCase={openCase} onNew={() => setNewIntervention({})} />
  } else {
    page = <AreaPage name={nav} cases={areaCases} onSelect={openCase} onNew={() => setShowNew(true)} />
  }

  return (
    <div className="app-shell">
      <Sidebar active={nav} open={sidebar} openCount={openCount} onToggle={() => setSidebar(!sidebar)} onNavigate={navigate} />
      <main className="main-area">
        <header className="topbar glass">
          <GlassLayer />
          <div className="breadcrumbs"><span>Arbetsrum</span><ChevronRight size={14} aria-hidden="true" /><b>{nav}</b>{current && <><ChevronRight size={14} aria-hidden="true" /><b>{linkName(current)}</b></>}</div>
          <div className="top-actions">
            <div className="demo-tag"><span aria-hidden="true" /> Demo med fiktiva data</div>
            <button className="icon-btn" aria-label="Återställ exempeldata" title="Återställ exempeldata" onClick={resetDemo}><RotateCcw size={16} /></button>
            <button className="icon-btn" aria-label="Hjälp" title="Hjälp" onClick={() => notify('Använd endast fiktiva eller avidentifierade uppgifter')}><CircleHelp size={17} /></button>
          </div>
        </header>
        <div className="content">{page}</div>
      </main>
      <MobileNav active={nav} onNavigate={navigate} />
      {showNew && <NewCaseModal defaultArea={nav} onClose={closeModal} onCreate={createCase} />}
      {showNewStudent && <StudentModal suggestedAlias={nextAlias(students)} onClose={() => setShowNewStudent(false)} onSave={(s) => { saveStudent(s); setShowNewStudent(false); openStudent(s.id) }} />}
      {newIntervention && <InterventionModal preset={newIntervention} students={students} goals={goals} cases={cases} onClose={() => setNewIntervention(null)} onSave={(i) => { saveIntervention(i, 'Insatsen planerades'); setNewIntervention(null); openIntervention(i.id) }} />}
      {reminderDialog && <ReminderModal {...reminderDialog} workspace={workspace} onClose={() => setReminderDialog(null)} onSave={saveReminder} onDelete={deleteReminder} onOpenLink={(link) => { setReminderDialog(null); open(link) }} />}
      {confirmation && <ConfirmDialog {...confirmation} onClose={closeConfirmation} />}
      {toast && <div className="toast glass" role="status"><GlassLayer /><CheckCircle2 size={16} aria-hidden="true" />{toast}</div>}
    </div>
  )
}

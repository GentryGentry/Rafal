import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, ChevronRight, CircleHelp, RotateCcw } from 'lucide-react'
import { ConfirmDialog, type Confirmation } from './components/ConfirmDialog'
import { NewCaseModal, type NewCaseInput } from './components/NewCaseModal'
import { Sidebar } from './components/Sidebar'
import { StudentModal } from './components/StudentForms'
import { filterCases, nextCaseId, sortCases, type SortKey } from './domain/cases'
import { GlassLayer } from './glass/GlassLayer'
import { formatFullDate } from './domain/dates'
import { createSeedWorkspace } from './domain/seed'
import { loadWorkspace, saveWorkspace } from './domain/storage'
import { nextAlias, upsert } from './domain/students'
import { LOCAL_OWNERSHIP, type CaseItem, type Goal, type Measurement, type Status, type Student, type Workspace } from './domain/types'
import { AreaPage } from './views/AreaPage'
import { CaseDetail } from './views/CaseDetail'
import { CasesPage } from './views/CasesPage'
import { Dashboard } from './views/Dashboard'
import { StudentDetail } from './views/StudentDetail'
import { StudentsPage } from './views/StudentsPage'

/** Nytt ändringsdatum på en post som sparas. */
function touched<T extends { updatedAt: string }>(record: T): T {
  return { ...record, updatedAt: new Date().toISOString() }
}

export default function App() {
  const [workspace, setWorkspace] = useState<Workspace>(() => loadWorkspace())
  const { cases, students, goals, measurements } = workspace
  const [nav, setNav] = useState('Översikt')
  const [selected, setSelected] = useState<string | null>(null)
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status | 'Alla'>('Alla')
  const [sort, setSort] = useState<SortKey>('updated')
  const [showNew, setShowNew] = useState(false)
  const [showNewStudent, setShowNewStudent] = useState(false)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [sidebar, setSidebar] = useState(true)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const activeCase = cases.find((c) => c.id === selected) ?? null
  const activeStudent = nav === 'Elever' ? students.find((s) => s.id === selectedStudent) ?? null : null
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

  function navigate(label: string) { setNav(label); setSelected(null); setSelectedStudent(null) }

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

  function createCase(input: NewCaseInput) {
    const id = nextCaseId(cases)
    const item: CaseItem = {
      id, ...LOCAL_OWNERSHIP, studentId: null, ...input, status: 'Pågår', owner: 'Jag', updatedAt: new Date().toISOString(), next: 'Planera nästa steg', phase: 0,
      notes: '', questions: ['Vad är den aktuella frågeställningen?', 'Vad fungerar redan bra?', 'Vilket underlag behöver samlas in?'],
    }
    setCases((prev) => [item, ...prev]); setShowNew(false); setSelected(id); notify('Ärendet skapades')
  }

  function resetDemo() {
    setConfirmation({
      title: 'Återställ exempeldata?', text: 'Allt innehåll ersätts med exempel. Dina ändringar försvinner.', action: 'Återställ',
      onConfirm: () => { setWorkspace(createSeedWorkspace()); setSelected(null); setSelectedStudent(null); notify('Exempeldata återställdes') },
    })
  }

  const closeModal = useCallback(() => setShowNew(false), [])
  const closeConfirmation = useCallback(() => setConfirmation(null), [])

  let page: React.ReactNode
  if (activeCase) {
    // key: ny komponentinstans per ärende, så att flikar och utkast inte läcker mellan ärenden.
    page = <CaseDetail key={activeCase.id} item={activeCase} students={students} backLabel={activeStudent?.alias ?? nav.toLowerCase()} onBack={() => setSelected(null)} onUpdate={(p) => updateCase(activeCase.id, p)} onNotify={notify} />
  } else if (nav === 'Översikt') {
    page = <Dashboard cases={cases} onSelect={setSelected} onNew={() => setShowNew(true)} onNavigate={navigate} />
  } else if (activeStudent) {
    page = (
      <StudentDetail key={activeStudent.id} student={activeStudent} goals={goals.filter((g) => g.studentId === activeStudent.id)} measurements={measurements}
        cases={cases.filter((c) => c.studentId === activeStudent.id)} onBack={() => setSelectedStudent(null)} onSelectCase={setSelected}
        onSaveStudent={saveStudent} onSaveGoal={saveGoal} onSaveMeasurement={saveMeasurement} onDeleteMeasurement={deleteMeasurement} />
    )
  } else if (nav === 'Elever') {
    page = <StudentsPage students={students} goals={goals} measurements={measurements} onSelect={setSelectedStudent} onNew={() => setShowNewStudent(true)} />
  } else if (nav === 'Ärenden') {
    page = <CasesPage cases={listed} query={query} setQuery={setQuery} status={status} setStatus={setStatus} sort={sort} setSort={setSort} onSelect={setSelected} onNew={() => setShowNew(true)} />
  } else {
    page = <AreaPage name={nav} cases={areaCases} onSelect={setSelected} onNew={() => setShowNew(true)} />
  }

  return (
    <div className="app-shell">
      <Sidebar active={nav} open={sidebar} openCount={openCount} onToggle={() => setSidebar(!sidebar)} onNavigate={navigate} />
      <main className="main-area">
        <header className="topbar glass">
          <GlassLayer />
          <div className="breadcrumbs"><span>Arbetsrum</span><ChevronRight size={14} aria-hidden="true" /><b>{nav}</b>{activeStudent && <><ChevronRight size={14} aria-hidden="true" /><b>{activeStudent.alias}</b></>}{activeCase && <><ChevronRight size={14} aria-hidden="true" /><b>{activeCase.id}</b></>}</div>
          <div className="top-actions">
            <div className="demo-tag"><span aria-hidden="true" /> DEMO · FIKTIVA DATA</div>
            <button className="icon-btn" aria-label="Återställ exempeldata" title="Återställ exempeldata" onClick={resetDemo}><RotateCcw size={16} /></button>
            <button className="icon-btn" aria-label="Hjälp" title="Hjälp" onClick={() => notify('Använd endast fiktiva eller avidentifierade uppgifter')}><CircleHelp size={17} /></button>
          </div>
        </header>
        <div className="content">{page}</div>
      </main>
      {showNew && <NewCaseModal defaultArea={nav} onClose={closeModal} onCreate={createCase} />}
      {showNewStudent && <StudentModal suggestedAlias={nextAlias(students)} onClose={() => setShowNewStudent(false)} onSave={(s) => { saveStudent(s); setShowNewStudent(false); setSelectedStudent(s.id) }} />}
      {confirmation && <ConfirmDialog {...confirmation} onClose={closeConfirmation} />}
      {toast && <div className="toast glass" role="status"><GlassLayer /><CheckCircle2 size={16} aria-hidden="true" />{toast}</div>}
    </div>
  )
}

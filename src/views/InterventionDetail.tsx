import { useState } from 'react'
import { ArrowLeft, Check, ChevronRight, Pencil, Play, Plus, RotateCcw, ShieldCheck, Trash2, X } from 'lucide-react'
import { EvaluationModal, InterventionModal, SessionModal, suggestedFollowUp } from '../components/InterventionForms'
import { DateBadge, InterventionBadge } from '../components/ui'
import { formatFullDate, toIsoDate } from '../domain/dates'
import { addEvaluation, countSessions, goalChange, logSession, nextDate, scopeLabel, scopeStudentIds, startIntervention } from '../domain/interventions'
import { newRecord } from '../domain/records'
import { formatNumber } from '../domain/students'
import type { CaseItem, Evaluation, Goal, Intervention, Measurement, Session, Student } from '../domain/types'

type Props = {
  intervention: Intervention
  students: Student[]
  goals: Goal[]
  measurements: Measurement[]
  cases: CaseItem[]
  backLabel: string
  onBack: () => void
  onSelectStudent: (id: string) => void
  onSelectCase: (id: string) => void
  onSave: (i: Intervention, message: string) => void
  onDelete: (i: Intervention) => void
}

type Dialog = { kind: 'edit' } | { kind: 'session'; session?: Session } | { kind: 'evaluation'; index?: number } | null

export function InterventionDetail({ intervention: i, students, goals, measurements, cases, backLabel, onBack, onSelectStudent, onSelectCase, onSave, onDelete }: Props) {
  const [dialog, setDialog] = useState<Dialog>(null)
  const close = () => setDialog(null)
  const today = toIsoDate(new Date())
  const ended = i.status === 'Avslutad'
  const next = nextDate(i)
  const count = countSessions(i.sessions)
  const sessions = [...i.sessions].sort((a, b) => b.date.localeCompare(a.date))
  // Platsen i listan följer med, eftersom utvärderingar saknar eget id.
  const evaluations = i.evaluations.map((evaluation, index) => ({ evaluation, index })).sort((a, b) => b.evaluation.date.localeCompare(a.evaluation.date))
  const scopeStudents = scopeStudentIds(i.scope).flatMap((id) => students.find((s) => s.id === id) ?? [])
  const linkedGoals = goals.filter((g) => i.goalIds.includes(g.id))
  const linkedCase = cases.find((c) => c.id === i.caseId)

  function saveSession(session: Session) {
    onSave(logSession(i, session), session.done ? 'Tillfället loggades' : 'Tillfället loggades som inställt')
  }

  function saveEvaluation(evaluation: Evaluation, index: number | undefined, nextFollowUp: string | null) {
    const updated = index === undefined ? addEvaluation(i, evaluation, nextFollowUp) : { ...i, evaluations: i.evaluations.map((e, n) => (n === index ? evaluation : e)) }
    onSave(updated, updated.status === 'Avslutad' && !ended ? 'Insatsen avslutades' : 'Utvärderingen sparades')
    close()
  }

  return (
    <div className="page detail-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={15} aria-hidden="true" /> Tillbaka till {backLabel}</button>
      <div className="detail-heading">
        <div>
          <div className="eyebrow">STÖDINSATS · {i.scope.level.toUpperCase()}</div><h1>{i.title}</h1><p className="lead">{scopeLabel(i.scope, students)}</p>
          <div className="badge-row"><InterventionBadge status={i.status} />{next && <DateBadge {...next} />}</div>
        </div>
        <div className="detail-actions">
          <button className="btn secondary" onClick={() => setDialog({ kind: 'edit' })}><Pencil size={14} /> Ändra</button>
          {i.status === 'Planerad' && <button className="btn primary" onClick={() => onSave(startIntervention(i, today), 'Insatsen startade')}><Play size={15} /> Starta nu</button>}
          {i.status === 'Pågår' && <button className="btn primary" onClick={() => setDialog({ kind: 'evaluation' })}>Utvärdera</button>}
          {ended && <button className="btn secondary" onClick={() => onSave({ ...i, status: 'Pågår', followUpDate: suggestedFollowUp() }, 'Insatsen återupptogs, med ny utvärdering om sex veckor')}><RotateCcw size={14} /> Återuppta</button>}
        </div>
      </div>

      <div className="detail-grid student-grid">
        <div className="goal-list">
          <section className="panel">
            <div className="section-heading"><div><h2>Genomförande</h2><p>{count.total ? `${count.done} av ${count.total} tillfällen blev av` : 'Logga varje tillfälle, så vet du vid utvärderingen om insatsen faktiskt blev av.'}</p></div></div>
            {count.total > 0 && <div className="mini-progress" role="progressbar" aria-label="Genomförda tillfällen" aria-valuemin={0} aria-valuemax={count.total} aria-valuenow={count.done}><span style={{ width: `${(count.done / count.total) * 100}%` }} /></div>}
            {!ended && (
              <div className="session-actions">
                <button className="btn secondary" disabled={i.sessions.some((s) => s.date === today)} onClick={() => saveSession({ id: newRecord().id, date: today, done: true, note: '' })}><Check size={15} /> Blev av idag</button>
                <button className="btn secondary" onClick={() => setDialog({ kind: 'session' })}><Plus size={15} /> Annat tillfälle</button>
              </div>
            )}
            <ul className="log-list">
              {sessions.map((s) => (
                <li key={s.id}>
                  <span className={`session-mark ${s.done ? 'done' : ''}`}>{s.done ? <Check size={12} aria-hidden="true" /> : <X size={12} aria-hidden="true" />}</span>
                  <div><b>{formatFullDate(s.date)}</b><span>{s.done ? 'Blev av' : 'Blev inte av'}{s.note && ` · ${s.note}`}</span></div>
                  <button className="icon-btn" onClick={() => setDialog({ kind: 'session', session: s })} aria-label={`Ändra tillfället ${formatFullDate(s.date)}`} title="Ändra"><Pencil size={14} /></button>
                  <button className="icon-btn" onClick={() => onSave({ ...i, sessions: i.sessions.filter((x) => x.id !== s.id) }, 'Tillfället togs bort')} aria-label={`Ta bort tillfället ${formatFullDate(s.date)}`} title="Ta bort"><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <div className="section-heading"><div><h2>Utvärderingar</h2>{!evaluations.length && <p>Ingen utvärdering är gjord än.</p>}</div></div>
            <ul className="log-list">
              {evaluations.map(({ evaluation: e, index }) => (
                <li key={index}>
                  <div><b>{formatFullDate(e.date)} · {e.decision}</b><span>Genomförande: {e.fidelity.toLowerCase()}</span><p>{e.effect}</p></div>
                  <button className="icon-btn" onClick={() => setDialog({ kind: 'evaluation', index })} aria-label={`Ändra utvärderingen ${formatFullDate(e.date)}`} title="Ändra"><Pencil size={14} /></button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="student-side">
          <section className="panel">
            <h2>Plan</h2>
            <dl className="plan-list">
              <dt>Syfte</dt><dd>{i.purpose || 'Inte angivet'}</dd>
              <dt>Omfattning</dt><dd>{i.frequency || 'Inte angiven'}</dd>
              <dt>Ansvarig</dt><dd>{i.responsible}</dd>
              <dt>Start</dt><dd>{i.startDate ? formatFullDate(i.startDate) : 'Inte bestämd'}</dd>
              {!ended && <><dt>Utvärderas</dt><dd>{i.followUpDate ? formatFullDate(i.followUpDate) : 'Inte bestämt'}</dd></>}
            </dl>
          </section>
          <section className="panel">
            <h2>Mål</h2>
            {linkedGoals.map((g) => {
              const change = goalChange(i, g, measurements)
              return (
                <div className="linked-goal" key={g.id}>
                  <b>{g.description}</b>
                  {i.scope.level === 'Grupp' && <span>{students.find((s) => s.id === g.studentId)?.alias}</span>}
                  <span>{change ? `${formatNumber(change.from)} → ${formatNumber(change.to)} ${change.unit} sedan start` : g.metric ? 'Inget mätt sedan insatsen startade' : 'Följs med beskrivningar på elevens profil'}</span>
                </div>
              )
            })}
            {linkedGoals.length > 0 && <p className="muted">Förändringen kan ha andra orsaker än insatsen.</p>}
            {!linkedGoals.length && <p className="muted">{i.scope.level === 'Organisation' ? 'Mål kopplas bara till insatser för elever och grupper.' : 'Inget mål är kopplat, så effekten går inte att följa i siffror. Välj mål under Ändra.'}</p>}
          </section>
          {(scopeStudents.length > 0 || linkedCase) && (
            <section className="panel link-panel">
              <h2>Hör ihop med</h2>
              {scopeStudents.map((s) => <button className="simple-case" key={s.id} onClick={() => onSelectStudent(s.id)}><div><b>{s.alias}</b><span>{s.grade}</span></div><ChevronRight size={15} aria-hidden="true" /></button>)}
              {linkedCase && <button className="simple-case" onClick={() => onSelectCase(linkedCase.id)}><div><b>{linkedCase.title}</b><span>{linkedCase.id}</span></div><ChevronRight size={15} aria-hidden="true" /></button>}
            </section>
          )}
          <button className="text-btn danger-link" onClick={() => onDelete(i)}><Trash2 size={14} /> Ta bort insatsen</button>
        </aside>
      </div>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Stödet ersätter inte professionell bedömning, skolans rutiner eller beslut enligt gällande regelverk.</div>

      {dialog?.kind === 'edit' && <InterventionModal intervention={i} students={students} goals={goals} cases={cases} onClose={close} onSave={(x) => { onSave(x, 'Insatsen sparades'); close() }} />}
      {dialog?.kind === 'session' && <SessionModal intervention={i} session={dialog.session} onClose={close} onSave={(s) => { saveSession(s); close() }} />}
      {dialog?.kind === 'evaluation' && <EvaluationModal intervention={i} evaluation={dialog.index === undefined ? undefined : i.evaluations[dialog.index]} onClose={close} onSave={(e, n) => saveEvaluation(e, dialog.index, n)} />}
    </div>
  )
}

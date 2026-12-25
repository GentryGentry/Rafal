import { ChevronLeft, ChevronRight, Plus, ShieldCheck } from 'lucide-react'
import { DatedRow } from '../components/DatedRow'
import { monthWeeks, shiftMonth, startOfMonth } from '../domain/calendar'
import { formatLongDate, parseIsoDate, toIsoDate } from '../domain/dates'
import type { DatedItem } from '../domain/reminders'
import type { IsoDate } from '../domain/types'

const WEEKDAYS = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön']
const MAX_IN_CELL = 2

type Props = {
  items: DatedItem[]
  /** Vald dag. Avgör också vilken månad som visas. */
  selected: IsoDate
  onSelectDay: (date: IsoDate) => void
  onOpenItem: (item: DatedItem) => void
  onToggleReminder: (id: string) => void
  onNewReminder: (date: IsoDate) => void
}

export function CalendarPage({ items, selected, onSelectDay, onOpenItem, onToggleReminder, onNewReminder }: Props) {
  const today = toIsoDate(new Date())
  const month = startOfMonth(selected)
  const onDay = (date: IsoDate) => items.filter((i) => i.dueDate === date)
  const chosen = onDay(selected)

  function step(by: number) {
    const next = shiftMonth(month, by)
    onSelectDay(next === startOfMonth(today) ? today : next)
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div><div className="eyebrow">PLANERING</div><h1>Kalender</h1><p className="lead">Uppföljningar, insatser, mål och egna påminnelser.</p></div>
        <button className="btn primary" onClick={() => onNewReminder(selected)}><Plus size={16} /> Ny påminnelse</button>
      </div>
      <div className="calendar-layout">
        <section className="panel calendar-panel">
          <div className="calendar-head">
            <h2 aria-live="polite">{parseIsoDate(month).toLocaleDateString('sv-SE', { month: 'long', year: 'numeric' })}</h2>
            <button className="btn secondary" onClick={() => onSelectDay(today)}>Idag</button>
            <button className="icon-btn" onClick={() => step(-1)} aria-label="Föregående månad" title="Föregående månad"><ChevronLeft size={17} /></button>
            <button className="icon-btn" onClick={() => step(1)} aria-label="Nästa månad" title="Nästa månad"><ChevronRight size={17} /></button>
          </div>
          <div className="calendar-grid">
            <span className="calendar-label" title="Vecka">v.</span>
            {WEEKDAYS.map((d) => <span className="calendar-label" key={d}>{d}</span>)}
            {monthWeeks(month).flatMap((week) => [
              <span className="calendar-week" key={`v${week.days[0]}`}>{week.number}</span>,
              ...week.days.map((date) => {
                const list = onDay(date)
                const className = ['calendar-day', date.slice(0, 7) !== month.slice(0, 7) && 'outside', date === today && 'today'].filter(Boolean).join(' ')
                return (
                  <button className={className} key={date} aria-pressed={date === selected} aria-current={date === today ? 'date' : undefined}
                    aria-label={`${formatLongDate(parseIsoDate(date))}, ${list.length ? `${list.length} att göra` : 'inget planerat'}`} onClick={() => onSelectDay(date)}>
                    <span className="calendar-number">{Number(date.slice(8))}</span>
                    {list.slice(0, MAX_IN_CELL).map((i) => <span className={`calendar-item ${i.done ? 'done' : i.state}`} key={i.key}>{i.title}</span>)}
                    {list.length > MAX_IN_CELL && <span className="calendar-more">+{list.length - MAX_IN_CELL}</span>}
                  </button>
                )
              }),
            ])}
          </div>
        </section>
        <section className="panel">
          <div className="section-heading"><div><h2 className="day-title">{formatLongDate(parseIsoDate(selected))}</h2></div></div>
          {chosen.map((item) => <DatedRow key={item.key} item={item} onOpen={onOpenItem} onToggle={onToggleReminder} />)}
          {!chosen.length && <p className="muted">Inget planerat den här dagen.</p>}
        </section>
      </div>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Kalendern finns bara i appen och är inte kopplad till någon annan kalender.</div>
    </div>
  )
}

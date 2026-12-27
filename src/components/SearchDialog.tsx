import { useEffect, useRef, useState } from 'react'
import { ClipboardList, LifeBuoy, Search, User, X } from 'lucide-react'
import { MAX_HITS, searchWorkspace } from '../domain/search'
import type { ReminderLink, Workspace } from '../domain/types'
import { GlassLayer } from '../glass/GlassLayer'

const ICONS = { student: User, case: ClipboardList, intervention: LifeBuoy }

export function SearchDialog({ workspace, onOpen, onClose }: { workspace: Workspace; onOpen: (link: ReminderLink) => void; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [opener] = useState(() => document.activeElement)
  const list = useRef<HTMLUListElement>(null)
  const hits = searchWorkspace(workspace, query)
  const shown = hits.slice(0, MAX_HITS)

  useEffect(() => () => { if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true }) }, [opener])
  useEffect(() => { list.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [active])

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown' && shown.length) { e.preventDefault(); setActive((active + 1) % shown.length) }
    else if (e.key === 'ArrowUp' && shown.length) { e.preventDefault(); setActive((active - 1 + shown.length) % shown.length) }
    else if (e.key === 'Enter' && shown[active]) { e.preventDefault(); onOpen(shown[active].link) }
    // Sökfältet och stängknappen är det enda som går att nå, så fokus stannar i dialogen.
    else if (e.key === 'Tab') {
      const stops = [...e.currentTarget.querySelectorAll<HTMLElement>('input,button.icon-btn')]
      e.preventDefault()
      stops[(stops.indexOf(document.activeElement as HTMLElement) + 1) % stops.length]?.focus()
    }
  }

  return (
    <div className="modal-backdrop search-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); onClose() } }}>
      <div className="modal glass search-dialog" role="dialog" aria-modal="true" aria-label="Sök" onKeyDown={onKeyDown}>
        <GlassLayer refract={false} />
        <div className="search-field">
          <Search size={17} aria-hidden="true" />
          <input autoFocus role="combobox" aria-label="Sök elever, ärenden och insatser" aria-expanded={shown.length > 0} aria-controls="search-hits" aria-activedescendant={shown[active] ? `hit-${active}` : undefined}
            autoComplete="off" value={query} onChange={(e) => { setQuery(e.target.value); setActive(0) }} placeholder="Sök elever, ärenden och insatser" />
          <button className="icon-btn" onClick={onClose} aria-label="Stäng"><X size={17} /></button>
        </div>
        <ul className="search-hits" id="search-hits" role="listbox" aria-label="Träffar" ref={list}>
          {shown.map(({ link, title, context }, i) => {
            const Icon = ICONS[link.kind]
            return (
              <li key={`${link.kind}:${link.id}`} id={`hit-${i}`} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={() => onOpen(link)}>
                <Icon size={16} aria-hidden="true" /><div><b>{title}</b><span>{context}</span></div>
              </li>
            )
          })}
        </ul>
        <p className="muted search-status" role="status">
          {!query.trim() ? 'Söker även i anteckningar, mål och syften.' : !hits.length ? 'Inget matchade. Prova ett kortare ord.' : hits.length > MAX_HITS ? `Visar ${MAX_HITS} av ${hits.length}. Skriv mer för att begränsa.` : ''}
        </p>
      </div>
    </div>
  )
}

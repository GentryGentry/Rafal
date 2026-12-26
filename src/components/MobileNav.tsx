import { useEffect, useRef, useState } from 'react'
import { Ellipsis } from 'lucide-react'
import { AREAS } from '../areas'
import { GlassLayer } from '../glass/GlassLayer'
import { MAIN_NAV } from './Sidebar'

/**
 * Flikrad för mobil, i stället för sidomenyn. Arbetsområdena ligger under Mer.
 * Menyn är alltid monterad och öppnas med en CSS-övergång, så den går att vända mitt i rörelsen.
 */
export function MobileNav({ active, onNavigate }: { active: string; onNavigate: (label: string) => void }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const more = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); more.current?.focus() } }
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('pointerdown', onDown); window.removeEventListener('keydown', onKey) }
  }, [open])

  function go(label: string) {
    setOpen(false)
    onNavigate(label)
    window.scrollTo(0, 0)
  }

  const current = (label: string) => (active === label ? 'page' as const : undefined)

  return (
    <div className="mobile-nav" ref={root}>
      <nav className="more-menu glass" id="more-menu" aria-label="Arbetsområden" data-open={open} inert={!open}>
        <GlassLayer refract={false} />
        {/* Egen rullyta: glaset ligger absolut och skulle annars rulla med */}
        <div className="more-list">
          {AREAS.map((a) => (
            <button className="nav-item" key={a.name} aria-current={current(a.name)} onClick={() => go(a.name)}>
              <a.icon size={18} aria-hidden="true" /><span>{a.name}</span>{a.kind === 'library' && <span className="nav-soon">Snart</span>}
            </button>
          ))}
        </div>
      </nav>
      <nav className="tab-bar glass" aria-label="Huvudmeny">
        <GlassLayer refract={false} />
        {MAIN_NAV.map(({ label, icon: Icon }) => (
          <button className="tab" key={label} aria-current={current(label)} onClick={() => go(label)}><Icon size={20} aria-hidden="true" />{label}</button>
        ))}
        <button className="tab" ref={more} aria-expanded={open} aria-controls="more-menu" aria-current={AREAS.some((a) => a.name === active) ? 'true' : undefined} onClick={() => setOpen(!open)}><Ellipsis size={20} aria-hidden="true" />Mer</button>
      </nav>
    </div>
  )
}

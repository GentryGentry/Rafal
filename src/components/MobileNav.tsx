import { GlassLayer } from '../glass/GlassLayer'
import { MAIN_NAV } from './Sidebar'

/** Flikrad för mobil, i stället för sidomenyn. Hjälpen nås från toppfältet. */
export function MobileNav({ active, onNavigate }: { active: string; onNavigate: (label: string) => void }) {
  return (
    <div className="mobile-nav">
      <nav className="tab-bar glass" aria-label="Huvudmeny">
        <GlassLayer refract={false} />
        {MAIN_NAV.map(({ label, short, icon: Icon }) => (
          <button className="tab" key={label} aria-current={active === label ? 'page' : undefined} onClick={() => onNavigate(label)}><Icon size={20} aria-hidden="true" />{short ?? label}</button>
        ))}
      </nav>
    </div>
  )
}

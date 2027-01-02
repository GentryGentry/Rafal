import { CalendarDays, CircleHelp, ClipboardList, LayoutDashboard, LifeBuoy, PanelLeftClose, PanelLeftOpen, Scale, Sparkles, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { ASSISTANT, HELP, INTERVENTIONS, LAW } from '../areas'
import { GlassLayer } from '../glass/GlassLayer'
import logo from '../logo.svg'

/** short används i flikraden på mobil, där bredden är knapp. */
export const MAIN_NAV: { label: string; short?: string; icon: LucideIcon }[] = [
  { label: 'Översikt', icon: LayoutDashboard },
  { label: 'Kalender', icon: CalendarDays },
  { label: 'Elever', icon: Users },
  { label: 'Ärenden', icon: ClipboardList },
  { label: INTERVENTIONS, short: 'Insatser', icon: LifeBuoy },
]

/** Uppslag och stöd. På mobil ligger de i toppfältet, eftersom flikraden är full. */
export const TOOL_NAV: { label: string; icon: LucideIcon }[] = [
  { label: ASSISTANT, icon: Sparkles },
  { label: LAW, icon: Scale },
]

export function Sidebar({ active, open, openCount, onToggle, onNavigate }: { active: string; open: boolean; openCount: number; onToggle: () => void; onNavigate: (label: string) => void }) {
  const item = (label: string, Icon: LucideIcon, extra?: React.ReactNode) => (
    <button
      key={label}
      className={`nav-item ${active === label ? 'active' : ''}`}
      aria-current={active === label ? 'page' : undefined}
      aria-label={open ? undefined : label}
      title={open ? undefined : label}
      onClick={() => onNavigate(label)}
    >
      <Icon size={17} aria-hidden="true" />{open && <span>{label}</span>}{open && extra}
    </button>
  )
  return (
    <aside className={`sidebar glass ${open ? '' : 'collapsed'}`}>
      <GlassLayer refract={false} />
      <div className="brand">
        <img className="brand-mark" src={logo} alt="" />
        {open && <div><div className="brand-name">DASH</div><div className="brand-sub">Arbetsrum</div></div>}
        <button className="icon-btn sidebar-toggle" onClick={onToggle} aria-label={open ? 'Fäll in menyn' : 'Fäll ut menyn'} title={open ? 'Fäll in menyn' : 'Fäll ut menyn'}>
          {open ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
        </button>
      </div>
      <nav className="main-nav" aria-label="Huvudmeny">
        {MAIN_NAV.map((n) => item(n.label, n.icon, n.label === 'Ärenden' ? <span className="nav-count">{openCount}</span> : null))}
      </nav>
      <nav className="main-nav tool-nav" aria-label="Stöd och uppslag">{TOOL_NAV.map((n) => item(n.label, n.icon))}</nav>
      <div className="sidebar-bottom">
        {item(HELP, CircleHelp)}
      </div>
    </aside>
  )
}

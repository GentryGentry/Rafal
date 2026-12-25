import { CalendarDays, ClipboardList, LayoutDashboard, PanelLeftClose, PanelLeftOpen, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { AREAS } from '../areas'
import { GlassLayer } from '../glass/GlassLayer'
import logo from '../logo.svg'

const MAIN_NAV = [
  { label: 'Översikt', icon: LayoutDashboard },
  { label: 'Kalender', icon: CalendarDays },
  { label: 'Elever', icon: Users },
  { label: 'Ärenden', icon: ClipboardList },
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
        {open && <div><div className="brand-name">DASH</div><div className="brand-sub">ARBETSRUM</div></div>}
        <button className="icon-btn sidebar-toggle" onClick={onToggle} aria-label={open ? 'Fäll in menyn' : 'Fäll ut menyn'} title={open ? 'Fäll in menyn' : 'Fäll ut menyn'}>
          {open ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
        </button>
      </div>
      <nav className="main-nav" aria-label="Huvudmeny">
        {open && <div className="workspace-label">ARBETSUTRYMME</div>}
        {MAIN_NAV.map((n) => item(n.label, n.icon, n.label === 'Ärenden' ? <span className="nav-count">{openCount}</span> : null))}
        {open && <div className="workspace-label section-label">SPECIALPEDAGOGISKT</div>}
        {AREAS.map((a) => item(a.name, a.icon, a.kind === 'library' ? <span className="nav-soon">Snart</span> : null))}
      </nav>
      <div className="sidebar-bottom">
        <div className="profile">{open && <><div className="avatar">SP</div><div className="profile-info"><b>Mitt arbetsrum</b><span>Personlig vy · lokal lagring</span></div></>}</div>
      </div>
    </aside>
  )
}

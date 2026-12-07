import { useEffect, useMemo, useState } from 'react'
import {
  Activity, Archive, ArrowDownUp, ArrowRight, BookOpen, CalendarDays, Check,
  CheckCircle2, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  ClipboardList, Clock3, FileText, Filter, GraduationCap, HeartHandshake,
  LayoutDashboard, Lightbulb, ListTodo, Menu, MessageCircle, MoreHorizontal,
  Plus, Search, Settings2, ShieldCheck, Sparkles, Users, X, Calculator,
  BookMarked, Target, PanelLeftClose, PanelLeftOpen
} from 'lucide-react'

type Status = 'Pågår' | 'Behöver följas upp' | 'Väntar på underlag' | 'Avslutat'
type Priority = 'Hög' | 'Normal' | 'Låg'
type CaseItem = {
  id: string; title: string; area: string; grade: string; status: Status;
  priority: Priority; owner: string; updated: string; next: string;
  phase: number; notes: string; questions: string[]
}

const initialCases: CaseItem[] = [
  { id:'SP-024', title:'Pedagogisk kartläggning', area:'Kartläggning', grade:'Årskurs 5', status:'Pågår', priority:'Hög', owner:'Jag', updated:'Idag', next:'Komplettera observationer i matematik', phase:2, notes:'Fiktivt exempel. Kartläggningen behöver belysa när undervisningssituationen fungerar bäst och vilka stödstrukturer som redan prövats.', questions:['I vilka situationer kommer eleven lättast igång?','Hur ges instruktioner – muntligt, skriftligt eller visuellt?','Vilka skillnader syns mellan ämnen och lärmiljöer?'] },
  { id:'SP-023', title:'Uppföljning av stödinsatser', area:'Stödinsatser', grade:'Årskurs 3', status:'Behöver följas upp', priority:'Hög', owner:'Jag', updated:'Igår', next:'Samla in lärarens uppföljning', phase:5, notes:'Fiktivt exempel. Följ upp både om insatserna genomförts och vilken effekt de haft för elevens lärande och delaktighet.', questions:['Har insatserna genomförts enligt plan?','Vilka tecken på utveckling kan beskrivas?','Behöver omfattning eller utformning justeras?'] },
  { id:'SP-022', title:'Läs- och skrivutveckling', area:'Läs och skriv', grade:'Årskurs 2', status:'Väntar på underlag', priority:'Normal', owner:'Jag', updated:'28 nov', next:'Ta del av pedagogiskt underlag', phase:1, notes:'Fiktivt exempel. Samla underlag om avkodning, läsflyt, språkförståelse, stavning och skrivande.', questions:['Vad visar underlagen om avkodning och läsflyt?','Hur ser elevens språkförståelse och ordförråd ut?','Vilken undervisning har eleven fått möjlighet att delta i?'] },
  { id:'SP-021', title:'Handledningssamtal – tillgänglig undervisning', area:'Handledning', grade:'Arbetslag 4–6', status:'Pågår', priority:'Normal', owner:'Jag', updated:'27 nov', next:'Förbered öppna reflektionsfrågor', phase:3, notes:'Fiktivt exempel. Samtalet ska undersöka samspelet mellan elev, undervisning och lärmiljö utan att lägga problemet enbart på individen.', questions:['När fungerar undervisningen som bäst för gruppen?','Vilka delar av upplägget kan göras tydligare?','Vilket litet test kan arbetslaget genomföra till nästa träff?'] },
  { id:'SP-020', title:'Elevhälsomöte – pedagogiskt underlag', area:'Elevhälsa', grade:'Årskurs 7', status:'Pågår', priority:'Låg', owner:'Jag', updated:'26 nov', next:'Färdigställ mötesagenda', phase:2, notes:'Fiktivt exempel. Håll isär observationer, hypoteser, beslut och ansvariga aktiviteter.', questions:['Vilken frågeställning behöver mötet besvara?','Vilket underlag är relevant och proportionerligt?','Vem ansvarar för respektive nästa steg?'] },
  { id:'SP-019', title:'Matematisk kunskapskartläggning', area:'Matematik', grade:'Årskurs 4', status:'Pågår', priority:'Normal', owner:'Jag', updated:'25 nov', next:'Analysera strategier och begreppsförståelse', phase:2, notes:'Fiktivt exempel. Undersök taluppfattning, strategier, begrepp, procedurer och problemlösning.', questions:['Vilka strategier använder eleven spontant?','Vilka begrepp verkar säkra respektive osäkra?','Hur påverkar representationer och konkret material?'] },
]

const areas = [
  {name:'Kartläggning', icon:ClipboardList, desc:'Pedagogiska kartläggningar och utredningar'},
  {name:'Stödinsatser', icon:ClipboardCheck, desc:'Extra anpassningar, särskilt stöd och uppföljning'},
  {name:'Handledning', icon:MessageCircle, desc:'Lärarsamtal och kollegial handledning'},
  {name:'Läs och skriv', icon:BookOpen, desc:'Avkodning, läsflyt, språk och skrivutveckling'},
  {name:'Matematik', icon:Calculator, desc:'Kunskapskartläggning och analys'},
  {name:'Elevhälsa', icon:HeartHandshake, desc:'Möten, agendor och uppföljningar'},
  {name:'Materialbank', icon:BookMarked, desc:'Pedagogiskt material och visuellt stöd'},
  {name:'Skolutveckling', icon:GraduationCap, desc:'Lärmiljöer och systematiskt kvalitetsarbete'},
  {name:'Dokument', icon:FileText, desc:'Dokumentation, mallar och administration'},
]

const stages = ['Signal','Inledande analys','Kartläggning','Pedagogisk bedömning','Planering av insatser','Genomförande','Uppföljning','Utvärdering']
const statusClass: Record<Status,string> = {'Pågår':'blue','Behöver följas upp':'amber','Väntar på underlag':'violet','Avslutat':'green'}

function App() {
  const [cases,setCases] = useState<CaseItem[]>(() => {
    try { const saved = localStorage.getItem('sph-cases'); return saved ? JSON.parse(saved) : initialCases } catch { return initialCases }
  })
  const [activeNav,setActiveNav] = useState('Översikt')
  const [selected,setSelected] = useState<string | null>(null)
  const [query,setQuery] = useState('')
  const [filter,setFilter] = useState('Alla statusar')
  const [showNew,setShowNew] = useState(false)
  const [sidebar,setSidebar] = useState(true)
  const [newTitle,setNewTitle] = useState('')
  const [newArea,setNewArea] = useState('Kartläggning')
  const [newGrade,setNewGrade] = useState('')
  const [newPriority,setNewPriority] = useState<Priority>('Normal')
  const [toast,setToast] = useState('')
  const [note,setNote] = useState('')
  const [showAll,setShowAll] = useState(false)

  useEffect(() => { localStorage.setItem('sph-cases',JSON.stringify(cases)) },[cases])
  const activeCase = cases.find(c=>c.id===selected) || null
  const filtered = useMemo(() => cases.filter(c => {
    const matches = (c.title+' '+c.id+' '+c.area+' '+c.grade).toLowerCase().includes(query.toLowerCase())
    const statusMatch = filter==='Alla statusar' || c.status===filter
    const navMatch = activeNav==='Översikt' || activeNav==='Ärenden' || activeNav==='Materialbank' || activeNav==='Dokument' || activeNav==='Skolutveckling' || c.area===activeNav
    return matches && statusMatch && navMatch
  }),[cases,query,filter,activeNav])
  const openCount = cases.filter(c=>c.status!=='Avslutat').length
  const followCount = cases.filter(c=>c.status==='Behöver följas upp').length
  const waitingCount = cases.filter(c=>c.status==='Väntar på underlag').length

  function notify(message:string) { setToast(message); window.setTimeout(()=>setToast(''),2600) }
  function updateCase(id:string,patch:Partial<CaseItem>) { setCases(prev=>prev.map(c=>c.id===id?{...c,...patch,updated:'Idag'}:c)) }
  function createCase() {
    if(!newTitle.trim()) return
    const id = 'SP-'+String(Math.max(24,...cases.map(c=>Number(c.id.split('-')[1])||0))+1).padStart(3,'0')
    const item:CaseItem = {id,title:newTitle.trim(),area:newArea,grade:newGrade.trim()||'Ej angiven',status:'Pågår',priority:newPriority,owner:'Jag',updated:'Idag',next:'Planera nästa steg',phase:0,notes:'Nytt ärende. Lägg till en kort, avidentifierad sammanfattning.',questions:['Vad är den aktuella frågeställningen?','Vad fungerar redan bra?','Vilket underlag behöver samlas in?']}
    setCases(prev=>[item,...prev]); setShowNew(false); setNewTitle(''); setNewGrade(''); setSelected(id); notify('Ärendet skapades')
  }
  function addNote() {
    if(!activeCase || !note.trim()) return
    updateCase(activeCase.id,{notes:activeCase.notes+'\\n\\n'+note.trim()}); setNote(''); notify('Anteckningen sparades')
  }
  function resetDemo() { setCases(initialCases); setSelected(null); notify('Exempeldata återställdes') }

  const navItems = [
    {label:'Översikt',icon:LayoutDashboard},
    {label:'Ärenden',icon:ClipboardList},
  ]

  return <div className="app-shell">
    <aside className={`sidebar ${sidebar?'':'collapsed'}`}>
      <div className="brand">
        <div className="brand-mark"><Activity size={18}/></div>
        {sidebar && <div><div className="brand-name">pedagogisk hub</div><div className="brand-sub">ARBETSRUM 1.0</div></div>}
        <button className="icon-btn sidebar-toggle" onClick={()=>setSidebar(!sidebar)} title="Fäll in menyn">{sidebar?<PanelLeftClose size={16}/>:<PanelLeftOpen size={16}/>}</button>
      </div>
      <div className="workspace-label">{sidebar?'ARBETSUTRYMME':''}</div>
      <nav className="main-nav">
        {navItems.map(n=><button key={n.label} className={`nav-item ${activeNav===n.label?'active':''}`} onClick={()=>{setActiveNav(n.label);setSelected(null)}}><n.icon size={17}/>{sidebar&&<span>{n.label}</span>}{n.label==='Ärenden'&&sidebar&&<span className="nav-count">{openCount}</span>}</button>)}
      </nav>
      {sidebar&&<div className="workspace-label section-label">SPECIALPEDAGOGISKT</div>}
      <nav className="main-nav">
        {areas.map(a=><button key={a.name} className={`nav-item ${activeNav===a.name?'active':''}`} onClick={()=>{setActiveNav(a.name);setSelected(null)}}><a.icon size={17}/>{sidebar&&<span>{a.name}</span>}</button>)}
      </nav>
      <div className="sidebar-bottom">
        <button className="nav-item" onClick={()=>notify('Inställningar kommer i en senare version')}><Settings2 size={17}/>{sidebar&&<span>Inställningar</span>}</button>
        <div className="profile">{sidebar&&<><div className="avatar">SP</div><div className="profile-info"><b>Mitt arbetsrum</b><span>Personlig vy</span></div><MoreHorizontal size={17}/></>}</div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <div className="breadcrumbs"><span>Arbetsrum</span><ChevronRight size={14}/><b>{activeNav}</b>{activeCase&&<><ChevronRight size={14}/><b>{activeCase.id}</b></>}</div>
        <div className="top-actions">
          <div className="demo-tag"><span></span> DEMO · FIKTIVA DATA</div>
          <button className="icon-btn" title="Hjälp" onClick={()=>notify('Använd endast fiktiva eller avidentifierade uppgifter')}><CircleHelp size={17}/></button>
          <div className="avatar small">SP</div>
        </div>
      </header>

      <div className="content">
        {activeCase ? <CaseDetail item={activeCase} onBack={()=>setSelected(null)} onUpdate={p=>updateCase(activeCase.id,p)} note={note} setNote={setNote} addNote={addNote}/> :
        activeNav==='Översikt' ? <Dashboard cases={cases} openCount={openCount} followCount={followCount} waitingCount={waitingCount} onSelect={setSelected} onNew={()=>setShowNew(true)} onNavigate={setActiveNav} /> :
        activeNav==='Ärenden' ? <CasesPage cases={filtered} query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} onSelect={setSelected} onNew={()=>setShowNew(true)} showAll={showAll} setShowAll={setShowAll}/> :
        <AreaPage name={activeNav} cases={filtered} onSelect={setSelected} onNew={()=>setShowNew(true)}/>}
      </div>
    </main>

    {showNew&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowNew(false)}}><div className="modal">
      <div className="modal-head"><div><div className="eyebrow">NYTT ARBETSÄRENDE</div><h2>Skapa ärende</h2></div><button className="icon-btn" onClick={()=>setShowNew(false)}><X size={18}/></button></div>
      <label>Ärendets rubrik<input autoFocus value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="Ex. Pedagogisk kartläggning"/></label>
      <div className="form-grid"><label>Arbetsområde<select value={newArea} onChange={e=>setNewArea(e.target.value)}>{areas.map(a=><option key={a.name}>{a.name}</option>}</select></label><label>Årskurs / grupp<input value={newGrade} onChange={e=>setNewGrade(e.target.value)} placeholder="Ex. Årskurs 4"/></label></div>
      <label>Prioritet<select value={newPriority} onChange={e=>setNewPriority(e.target.value as Priority)}><option>Normal</option><option>Hög</option><option>Låg</option></select></label>
      <div className="privacy-note"><ShieldCheck size={16}/><span>Använd endast fiktiva eller helt avidentifierade uppgifter i denna prototyp.</span></div>
      <div className="modal-actions"><button className="btn secondary" onClick={()=>setShowNew(false)}>Avbryt</button><button className="btn primary" onClick={createCase} disabled={!newTitle.trim()}><Plus size={16}/> Skapa ärende</button></div>
    </div></div>}

    {toast&&<div className="toast"><CheckCircle2 size={16}/>{toast}</div>}
  </div>
}

function Dashboard({cases,openCount,followCount,waitingCount,onSelect,onNew,onNavigate}:{cases:CaseItem[],openCount:number,followCount:number,waitingCount:number,onSelect:(id:string)=>void,onNew:()=>void,onNavigate:(s:string)=>void}) {
  const recent = [...cases].filter(c=>c.status!=='Avslutat').slice(0,4)
  return <div className="page">
    <div className="welcome-row"><div><div className="eyebrow">TISDAG 1 DECEMBER 2026</div><h1>God arbetsdag.</h1><p className="lead">En samlad överblick över ditt specialpedagogiska arbete.</p></div><button className="btn primary" onClick={onNew}><Plus size={16}/> Nytt ärende</button></div>
    <div className="stat-grid">
      <Stat icon={ClipboardList} label="Pågående ärenden" value={openCount} sub="Alla aktiva processer" tone="blue"/>
      <Stat icon={Clock3} label="Behöver följas upp" value={followCount} sub="Nästa steg att prioritera" tone="amber"/>
      <Stat icon={FileText} label="Väntar på underlag" value={waitingCount} sub="Inväntar komplettering" tone="violet"/>
      <Stat icon={CheckCircle2} label="Avslutade" value={cases.filter(c=>c.status==='Avslutat').length} sub="I denna arbetsyta" tone="green"/>
    </div>
    <div className="dashboard-grid">
      <section className="panel recent-panel">
        <div className="section-heading"><div><h2>Pågående ärenden</h2><p>Fortsätt där du senast arbetade.</p></div><button className="text-btn" onClick={()=>onNavigate('Ärenden')}>Visa alla <ArrowRight size={14}/></button></div>
        <div className="case-list">
          {recent.map(c=><button className="case-row" key={c.id} onClick={()=>onSelect(c.id)}>
            <div className="case-icon"><ClipboardList size={17}/></div><div className="case-main"><div className="case-title-line"><b>{c.title}</b><span className="case-id">{c.id}</span></div><div className="case-meta">{c.area} <span>·</span> {c.grade}</div><div className="mini-progress"><span style={{width:`${(c.phase+1)/8*100}%`}}/></div></div>
            <div className="case-side"><StatusBadge status={c.status}/><span className="updated">{c.updated}</span></div><ChevronRight size={16} className="row-chevron"/>
          </button>)}
          {!recent.length&&<Empty text="Inga aktiva ärenden ännu."/>}
        </div>
      </section>
      <section className="panel next-panel">
        <div className="section-heading"><div><h2>Att hålla koll på</h2><p>Små steg som för arbetet framåt.</p></div><ListTodo size={18} className="muted-icon"/></div>
        <div className="todo-item"><div className="todo-dot amber-dot"/><div><b>Följ upp stödinsatser</b><p>Kontrollera genomförande och effekt.</p><span>SP-023 · Behöver följas upp</span></div></div>
        <div className="todo-item"><div className="todo-dot violet-dot"/><div><b>Komplettera underlag</b><p>Samla in pedagogiskt underlag.</p><span>SP-022 · Väntar på underlag</span></div></div>
        <div className="tip-card"><div className="tip-icon"><Lightbulb size={17}/></div><div><b>Arbeta med nästa lilla steg</b><p>Avgränsa vad som behöver bli tydligare innan du går vidare i processen.</p></div></div>
      </section>
    </div>
    <section className="area-section"><div className="section-heading"><div><h2>Arbetsområden</h2><p>Gå direkt till den del av uppdraget du arbetar med.</p></div></div><div className="area-grid">{areas.map(a=><button className="area-card" key={a.name} onClick={()=>onNavigate(a.name)}><div className="area-icon"><a.icon size={18}/></div><div><b>{a.name}</b><p>{a.desc}</p></div><ArrowRight size={15} className="area-arrow"/></button>)}</div></section>
    <div className="footnote"><ShieldCheck size={14}/> Prototyp med fiktiva exempeldata. Använd inte riktiga elevuppgifter.</div>
  </div>
}

function Stat({icon:Icon,label,value,sub,tone}:{icon:any,label:string,value:number,sub:string,tone:string}) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={17}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-sub">{sub}</div></div>
}
function StatusBadge({status}:{status:Status}) { return <span className={`status-badge ${statusClass[status]}`}><i/>{status}</span> }

function CasesPage({cases,query,setQuery,filter,setFilter,onSelect,onNew,showAll,setShowAll}:{cases:CaseItem[],query:string,setQuery:(s:string)=>void,filter:string,setFilter:(s:string)=>void,onSelect:(id:string)=>void,onNew:()=>void,showAll:boolean,setShowAll:(b:boolean)=>void}) {
  return <div className="page">
    <div className="page-heading"><div><div className="eyebrow">ARBETSHANTERING</div><h1>Ärenden</h1><p className="lead">Samla, prioritera och följ varje process från signal till utvärdering.</p></div><button className="btn primary" onClick={onNew}><Plus size={16}/> Nytt ärende</button></div>
    <div className="toolbar"><div className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Sök på ärende, ID eller område..."/></div><div className="filterbox"><Filter size={15}/><select value={filter} onChange={e=>setFilter(e.target.value)}><option>Alla statusar</option><option>Pågår</option><option>Behöver följas upp</option><option>Väntar på underlag</option><option>Avslutat</option></select></div><button className="icon-btn bordered" onClick={()=>setShowAll(!showAll)} title="Visa alternativ"><ArrowDownUp size={16}/></button></div>
    <div className="panel table-panel"><div className="table-head"><span>ÄRENDE</span><span>OMRÅDE</span><span>STATUS</span><span>PRIORITET</span><span>SENAST ÄNDRAD</span><span/></div>
      {cases.map(c=><button className="table-row" key={c.id} onClick={()=>onSelect(c.id)}><div className="table-case"><b>{c.title}</b><span>{c.id} · {c.grade}</span></div><span className="table-area">{c.area}</span><StatusBadge status={c.status}/><span className={`priority ${c.priority.toLowerCase()}`}>{c.priority}</span><span className="updated">{c.updated}</span><ChevronRight size={16} className="row-chevron"/></button>)}
      {!cases.length&&<Empty text="Inga ärenden matchar din sökning."/>}
    </div>
    <div className="footnote"><ShieldCheck size={14}/> Ärendeöversikten innehåller endast fiktiva exempeluppgifter i denna version.</div>
  </div>
}

function CaseDetail({item,onBack,onUpdate,note,setNote,addNote}:{item:CaseItem,onBack:()=>void,onUpdate:(p:Partial<CaseItem>)=>void,note:string,setNote:(s:string)=>void,addNote:()=>void}) {
  const [tab,setTab] = useState('Översikt')
  const [questionDone,setQuestionDone] = useState<number[]>([])
  return <div className="page detail-page">
    <button className="back-link" onClick={onBack}><ChevronRight size={15} className="back-chevron"/> Tillbaka till översikten</button>
    <div className="detail-heading"><div><div className="eyebrow">{item.id} · {item.area.toUpperCase()}</div><h1>{item.title}</h1><p className="lead">{item.grade} <span>·</span> Senast ändrad {item.updated}</p></div><div className="detail-actions"><StatusBadge status={item.status}/><button className="btn secondary" onClick={()=>onUpdate({status:item.status==='Pågår'?'Behöver följas upp':'Pågår'})}><ArrowDownUp size={15}/> Ändra status</button></div></div>
    <div className="detail-tabs">{['Översikt','Process','Anteckningar','AI-stöd'].map(t=><button className={tab===t?'selected':''} onClick={()=>setTab(t)} key={t}>{t}</button>)}</div>
    {tab==='Översikt'&&<div className="detail-grid">
      <section className="panel detail-main"><div className="section-heading"><div><h2>Ärendets process</h2><p>Markera var i arbetsflödet ärendet befinner sig.</p></div></div><div className="stage-list">{stages.map((s,i)=><button key={s} className={`stage ${i===item.phase?'current':i<item.phase?'done':''}`} onClick={()=>onUpdate({phase:i})}><span className="stage-number">{i<item.phase?<Check size={13}/>:i+1}</span><span>{s}</span>{i===item.phase&&<span className="current-label">Aktuellt steg</span>}</button>)}</div></section>
      <section className="panel"><div className="section-heading"><div><h2>Nästa steg</h2><p>Det viktigaste att göra härnäst.</p></div><Target size={17} className="muted-icon"/></div><div className="next-action"><div className="next-action-icon"><ListTodo size={18}/></div><b>{item.next}</b><p>Planera ett konkret nästa steg och tydliggör vem som ansvarar.</p></div><label className="field-label">Prioritet<select value={item.priority} onChange={e=>onUpdate({priority:e.target.value as Priority})}><option>Hög</option><option>Normal</option><option>Låg</option></select></label><label className="field-label">Status<select value={item.status} onChange={e=>onUpdate({status:e.target.value as Status})}><option>Pågår</option><option>Behöver följas upp</option><option>Väntar på underlag</option><option>Avslutat</option></select></label></section>
    </div>}
    {tab==='Process'&&<section className="panel process-panel"><h2>Arbetsflöde</h2><p className="panel-desc">En gemensam struktur som stödjer professionell bedömning – inte automatiska beslut.</p><div className="stage-list full">{stages.map((s,i)=><button key={s} className={`stage ${i===item.phase?'current':i<item.phase?'done':''}`} onClick={()=>onUpdate({phase:i})}><span className="stage-number">{i<item.phase?<Check size={13}/>:i+1}</span><span>{s}</span>{i===item.phase&&<span className="current-label">Aktuellt steg</span>}</button>)}</div></section>}
    {tab==='Anteckningar'&&<section className="panel notes-panel"><h2>Arbetsanteckningar</h2><p className="panel-desc">Håll anteckningarna korta, relevanta och avidentifierade.</p><div className="notes-content">{item.notes.split('\\n').map((line,i)=><p key={i}>{line}</p>)}</div><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Skriv en ny fiktiv eller avidentifierad arbetsanteckning..."/><button className="btn primary" onClick={addNote} disabled={!note.trim()}><Plus size={15}/> Lägg till anteckning</button></section>}
    {tab==='AI-stöd'&&<section className="panel ai-panel"><div className="ai-header"><div className="ai-symbol"><Sparkles size={18}/></div><div><h2>Pedagogiskt reflektionsstöd</h2><p>Frågor att använda som stöd i din professionella analys.</p></div><span className="local-label">UTAN AI-KOPPLING</span></div><div className="privacy-note"><ShieldCheck size={16}/><span>Detta är statiska reflektionsfrågor i version 1.0. Ingen information skickas till en AI-tjänst.</span></div><h3>Frågor att överväga</h3>{item.questions.map((q,i)=><label className="question-row" key={q}><input type="checkbox" checked={questionDone.includes(i)} onChange={e=>setQuestionDone(old=>e.target.checked?[...old,i]:old.filter(x=>x!==i))}/><span>{q}</span></label>)}<div className="prompt-box"><b>Prompt att använda i ChatGPT</b><p>Hjälp mig att resonera kring ett pedagogiskt ärende. Skilj mellan observerade fakta, hypoteser och frågor som behöver undersökas vidare. Föreslå relevanta pedagogiska nästa steg utan att dra slutsatser om diagnos eller fatta beslut om stöd.</p><button className="btn secondary" onClick={()=>navigator.clipboard?.writeText('Hjälp mig att resonera kring ett pedagogiskt ärende. Skilj mellan observerade fakta, hypoteser och frågor som behöver undersökas vidare. Föreslå relevanta pedagogiska nästa steg utan att dra slutsatser om diagnos eller fatta beslut om stöd.')}><FileText size={14}/> Kopiera prompt</button></div></section>}
    <div className="footnote"><ShieldCheck size={14}/> AI-stödet ersätter inte professionell bedömning, skolans rutiner eller beslut enligt gällande regelverk.</div>
  </div>
}

function AreaPage({name,cases,onSelect,onNew}:{name:string,cases:CaseItem[],onSelect:(id:string)=>void,onNew:()=>void}) {
  const area=areas.find(a=>a.name===name)
  const Icon=area?.icon||FileText
  return <div className="page"><div className="page-heading"><div><div className="eyebrow">SPECIALPEDAGOGISKT ARBETE</div><div className="area-title"><div className="large-area-icon"><Icon size={22}/></div><div><h1>{name}</h1><p className="lead">{area?.desc||'Arbetsyta och stödmaterial'}</p></div></div></div><button className="btn primary" onClick={onNew}><Plus size={16}/> Nytt ärende</button></div>
    <div className="area-content-grid"><section className="panel"><div className="section-heading"><div><h2>Aktuella ärenden</h2><p>Ärenden kopplade till arbetsområdet.</p></div></div>{cases.length?cases.map(c=><button className="simple-case" key={c.id} onClick={()=>onSelect(c.id)}><div><b>{c.title}</b><span>{c.id} · {c.grade}</span></div><StatusBadge status={c.status}/><ChevronRight size={15}/></button>):<Empty text="Det finns inga ärenden i detta arbetsområde ännu."/>}</section>
    <section className="panel resources-panel"><div className="section-heading"><div><h2>Arbetsstöd</h2><p>Struktur för nästa steg.</p></div><Lightbulb size={17} className="muted-icon"/></div><div className="resource-item"><div className="resource-icon"><ClipboardCheck size={17}/></div><div><b>Förberedelse</b><p>Formulera syfte, frågeställning och vilket underlag som behövs.</p></div></div><div className="resource-item"><div className="resource-icon"><MessageCircle size={17}/></div><div><b>Reflektion</b><p>Skilj mellan observation, tolkning och hypotes.</p></div></div><div className="resource-item"><div className="resource-icon"><Target size={17}/></div><div><b>Uppföljning</b><p>Bestäm vad som ska följas upp, när och av vem.</p></div></div></section></div>
    <div className="footnote"><ShieldCheck size={14}/> Arbetsstödet är generellt. Följ alltid huvudmannens rutiner och gällande styrdokument.</div>
  </div>
}
function Empty({text}:{text:string}) {return <div className="empty-state"><div className="empty-icon"><Search size={18}/></div><p>{text}</p></div>}

export default App

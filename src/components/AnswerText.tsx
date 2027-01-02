import { splitReferences, type Section } from '../domain/law'

type Props = { text: string; sections: Section[]; onOpenLaw: (query: string) => void }

/** Fetstil och paragrafer. Allt blir text, aldrig HTML. En paragraf som inte finns i lagen går inte att öppna. */
function Inline({ text, sections, onOpenLaw }: Props) {
  return text.split(/(\*\*[^*]+\*\*)/).map((piece, i) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(piece)
    const parts = splitReferences(bold ? bold[1] : piece).map((p, j) => {
      if (typeof p === 'string') return p
      const known = sections.some((s) => s.chapter === p.chapter && s.number === p.number)
      return known
        ? <button key={j} className="law-ref" onClick={() => onOpenLaw(p.label)}>{p.label}</button>
        : <span key={j} className="law-unknown" title="Paragrafen finns inte i skollagen">{p.label} (finns inte i skollagen)</span>
    })
    return bold ? <b key={i}>{parts}</b> : <span key={i}>{parts}</span>
  })
}

/** Den enkla formatering som AI-stödet använder: stycken, rubriker och listor. */
export function AnswerText(props: Props) {
  const blocks: { kind: 'p' | 'h' | 'ul' | 'ol'; lines: string[] }[] = []
  let open = false
  for (const raw of props.text.split('\n')) {
    const line = raw.trim()
    if (!line || /^-{3,}$/.test(line)) { open = false; continue }
    const match = /^(#{1,4}\s+|[-*•]\s+|\d+[.)]\s+)(.*)$/.exec(line)
    const kind = !match ? 'p' : match[1].startsWith('#') ? 'h' : /^\d/.test(match[1]) ? 'ol' : 'ul'
    const last = blocks.at(-1)
    if (last?.kind === kind && kind !== 'h' && (kind !== 'p' || open)) last.lines.push(match ? match[2] : line)
    else blocks.push({ kind, lines: [match ? match[2] : line] })
    open = true
  }
  return (
    <div className="answer-text">
      {blocks.map(({ kind, lines }, i) => {
        if (kind === 'h') return <h3 key={i}><Inline {...props} text={lines[0]} /></h3>
        if (kind === 'p') return <p key={i}><Inline {...props} text={lines.join(' ')} /></p>
        const List = kind
        return <List key={i}>{lines.map((l, j) => <li key={j}><Inline {...props} text={l} /></li>)}</List>
      })}
    </div>
  )
}

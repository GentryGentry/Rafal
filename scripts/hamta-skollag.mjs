// Hämtar skollagen från riksdagens öppna data och skriver src/domain/skollag.json.
// Kör "npm run skollag" när lagen har ändrats. Med ett filnamn som argument läses filen i stället för nätet.
import { readFileSync, writeFileSync } from 'node:fs'

const SOURCE = 'https://data.riksdagen.se/dokument/sfs-2010-800.text'
const TARGET = new URL('../src/domain/skollag.json', import.meta.url)

const raw = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : await (await fetch(SOURCE)).text()
const lines = raw.replace(/\r/g, '').split('\n').map((l) => l.trimEnd())
const amendedThrough = /^Ändrad:\s+t\.o\.m\. SFS (\S+)/m.exec(raw)?.[1]
if (!amendedThrough) throw new Error('Hittar inte vilken ändring texten gäller till och med')

const start = lines.findIndex((l) => /^1 kap\. /.test(l))
const end = lines.findIndex((l) => l === 'Övergångsbestämmelser')
if (start < 0 || end < 0) throw new Error('Filen har ett annat format än väntat')

// Block är text mellan tomrader.
const blocks = []
let block = []
for (const line of [...lines.slice(start, end), '']) {
  if (line.trim()) block.push(line.trim())
  else if (block.length) { blocks.push(block); block = [] }
}

// På något ställe saknas tomraden mellan en paragrafs sista mening och nästa rubrik.
for (let i = 0; i < blocks.length; i++) {
  const b = blocks[i]
  if (b.length > 1 && /Lag \(\d{4}:\d+\)\.$/.test(b.at(-2)) && !/[.,:;]$/.test(b.at(-1))) blocks.splice(i, 1, b.slice(0, -1), b.slice(-1))
}

/** Riksdagens text är radbruten för hand, ibland mitt i ord. */
function join(parts) {
  return parts.reduce((text, line) => {
    if (!text) return line
    if (/\d( [a-z])?-$/.test(text) && /^\d/.test(line)) return text + line
    if (/Rh-$/.test(text)) return text + line
    if (/\p{L}-$/u.test(text) && /^\p{Ll}/u.test(line) && !/^(och|eller)\b/.test(line)) return text.slice(0, -1) + line
    return `${text} ${line}`
  }, '').replace(/ +([),.])/g, '$1').replace(/ {2,}/g, ' ')
}
const dates = (tags) => {
  const text = tags.join(' ')
  const from = /I:(\d{4}-\d\d-\d\d)/.exec(text)?.[1]
  const until = /U:(\d{4}-\d\d-\d\d)/.exec(text)?.[1]
  return { ...(from && { from }), ...(until && { until }) }
}
const TAG = /^\/[^/]+\/$/
const CHAPTER = /^(\d+(?: [a-z])?) kap\. (\D.*)$/
const SECTION = /^(\d+(?: [a-z])?) (?:§ ?(\/[^/]+\/)?|(\/[^/]+\/))\s*(.*)$/

const chapters = []
const sections = []
let chapter = null
let chapterDates = {}
let headings = []
let current = null
const startsSection = (b) => { const first = b.find((l) => !TAG.test(l)) ?? ''; return SECTION.test(first) || CHAPTER.test(first) }

blocks.forEach((b, i) => {
  const tags = []
  let rest = [...b]
  while (rest.length && TAG.test(rest[0])) tags.push(rest.shift())
  if (!rest.length) return
  const ch = CHAPTER.exec(rest[0])
  if (ch) {
    chapter = ch[1]
    chapterDates = dates(tags)
    chapters.push({ number: chapter, title: join([ch[2], ...rest.slice(1)]), ...chapterDates })
    headings = []; current = null
    return
  }
  const sec = SECTION.exec(rest[0])
  if (sec) {
    rest = [sec[4], ...rest.slice(1)].filter(Boolean)
    const own = [sec[2] ?? sec[3] ?? '']
    while (rest.length && TAG.test(rest[0])) own.push(rest.shift())
    const period = { ...chapterDates, ...dates(own) }
    const fits = (h) => (!h.until || !period.from || h.until > period.from) && (!h.from || (period.from && h.from <= period.from) || (!period.from && !period.until))
    current = { chapter, number: sec[1], heading: headings.findLast(fits)?.text ?? chapters.at(-1).title, text: join(rest), ...period }
    // Tomma skal efter upphävda eller flyttade paragrafer har ingen regel att visa.
    if (!/^Har (upphävts|betecknats)/.test(current.text)) sections.push(current)
    return
  }
  const text = join(rest)
  const next = blocks.slice(i + 1).find((n) => startsSection(n) || /[.,:;]$/.test(n.at(-1)) || /^(-|\d)/.test(n[0]))
  const heading = tags.some((t) => t.startsWith('/Rubriken')) || (!/[.,:;]$/.test(text) && !/^(-|\d)/.test(text) && text.length < 220 && next && startsSection(next))
  if (heading) headings.push({ text, ...dates(tags) })
  else if (current) current.text += `\n\n${text}`
})

const law = { amendedThrough, fetched: new Date().toISOString().slice(0, 10), source: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/skollag-2010800_sfs-2010-800/', chapters, sections }
if (sections.length < 800 || sections.some((s) => !s.text)) throw new Error(`Något gick fel: ${sections.length} paragrafer, tomma: ${sections.filter((s) => !s.text).map((s) => `${s.chapter}:${s.number}`)}`)
writeFileSync(TARGET, `${JSON.stringify(law, null, 1)}\n`)
console.log(`${sections.length} paragrafer i ${chapters.length} kapitel, till och med SFS ${amendedThrough}`)

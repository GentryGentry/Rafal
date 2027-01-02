import type { IsoDate } from './types'

/** En paragraf i en viss lydelse. Samma paragraf kan finnas två gånger, före och efter en ändring. */
export type Section = { chapter: string; number: string; heading: string; text: string; from?: IsoDate; until?: IsoDate }
export type Law = { amendedThrough: string; fetched: IsoDate; source: string; chapters: { number: string; title: string; from?: IsoDate; until?: IsoDate }[]; sections: Section[] }

export const sectionLabel = (s: Pick<Section, 'chapter' | 'number'>) => `${s.chapter} kap. ${s.number} §`

const active = (s: { from?: IsoDate; until?: IsoDate }, today: IsoDate) => (!s.from || s.from <= today) && (!s.until || s.until > today)

/** Alla paragrafer som gäller, och därefter beslutade paragrafer som ännu inte har någon gällande motsvarighet. */
export function currentSections(law: Law, today: IsoDate): Section[] {
  const now = law.sections.filter((s) => active(s, today))
  const added = law.sections.filter((s) => isFuture(s, today) && !now.some((c) => c.chapter === s.chapter && c.number === s.number))
  return [...now, ...added.filter((s, i) => added.findIndex((a) => a.chapter === s.chapter && a.number === s.number) === i)]
}

export const isFuture = (s: Section, today: IsoDate) => Boolean(s.from && s.from > today)
export const chaptersInForce = (law: Law, today: IsoDate) => law.chapters.filter((c) => active(c, today))

/** Beslutade ändringar av paragrafen som inte har börjat gälla. */
export function upcomingVersions(law: Law, { chapter, number }: Pick<Section, 'chapter' | 'number'>, today: IsoDate): Section[] {
  return law.sections.filter((s) => s.chapter === chapter && s.number === number && s.from && s.from > today)
}

const ENDINGS = /(?:ernas|arnas|ornas|erna|arna|orna|ande|ens|ets|en|et|ar|er|or|na|a|e|n|t|s)$/

/** Kapar böjningen, så att ”åtgärdsprogrammet” hittar ”åtgärdsprogram”. */
function stem(word: string): string {
  const short = word.replace(ENDINGS, '')
  const base = short.length >= 4 ? short : word
  return base.replace(/(.)\1$/, '$1')
}

const SMALL = new Set('och att det som den för med har kan ska inte hur vad när till från eller ett man jag vi får om av på är en i de dem sin sitt sina måste vill finns enligt lagen skollagen säger står gäller vilka vilket vilken elev eleven elever elevens skola skolan barn'.split(' '))

export function searchTerms(query: string): string[] {
  const words = query.toLowerCase().match(/[\p{L}\d]+/gu) ?? []
  const useful = words.filter((w) => w.length > 2 && !SMALL.has(w))
  return [...new Set((useful.length ? useful : words).map(stem))]
}

const REFERENCE = /(\d+(?:\s[a-z])?)\s*kap\.?\s*(?:(\d+(?:\s?[a-z])?)(?:\s*§|$))?/i

/** all: alla ord måste finnas (sökrutan). any: så många som möjligt, ovanliga ord väger tyngst (underlag till AI). */
export function searchLaw(sections: Section[], query: string, mode: 'all' | 'any' = 'all'): Section[] {
  const ref = REFERENCE.exec(query)
  if (ref) {
    const number = ref[2]?.replace(/(\d)([a-z])/i, '$1 $2').toLowerCase()
    const exact = sections.filter((s) => s.chapter === ref[1].toLowerCase() && (!number || s.number === number))
    if (exact.length && mode === 'all') return exact
  }
  const terms = searchTerms(query)
  if (!terms.length) return []
  const texts = sections.map((s) => ({ s, heading: s.heading.toLowerCase(), text: s.text.toLowerCase() }))
  const weights = terms.map((t) => {
    const n = texts.filter((x) => x.heading.includes(t) || x.text.includes(t)).length
    return n ? Math.log(1 + sections.length / n) : 0
  })
  return texts
    .map(({ s, heading, text }) => {
      let score = 0
      let found = 0
      terms.forEach((t, i) => {
        const count = Math.min(text.split(t).length - 1, 3)
        const inHeading = heading.includes(t)
        if (count || inHeading) found++
        score += weights[i] * (count + (inHeading ? 4 : 0))
      })
      // Reglerna om stöd i skolan före motsvarande regler för förskola och vuxenutbildning.
      return { s, score: s.chapter === '3' ? score * 1.5 : score, found }
    })
    .filter(({ score, found }) => score > 0 && (mode === 'any' || found === terms.length))
    .sort((a, b) => b.score - a.score)
    .map(({ s }) => s)
}

export type TextPart = string | { label: string; chapter: string; number: string }

/** Delar upp text vid hänvisningar som ”3 kap. 7 §”, så att de går att öppna. */
export function splitReferences(text: string): TextPart[] {
  const parts: TextPart[] = []
  let at = 0
  for (const m of text.matchAll(/(\d+(?:\s[a-z])?)\s*kap\.?\s*(\d+)(?:\s?([a-z]))?\s*§/gi)) {
    if (m.index > at) parts.push(text.slice(at, m.index))
    parts.push({ label: m[0], chapter: m[1].toLowerCase(), number: m[3] ? `${m[2]} ${m[3].toLowerCase()}` : m[2] })
    at = m.index + m[0].length
  }
  if (at < text.length) parts.push(text.slice(at))
  return parts
}

import { currentSections, isFuture, searchLaw, sectionLabel, upcomingVersions, type Law, type Section } from './law'
import type { CaseItem, Intervention, IsoDate, Student } from './types'

/** sent är det som faktiskt skickades, med lagtext och ärende. text är det som visas. */
export type ChatTurn = { role: 'user' | 'assistant'; text: string; sent: string }

const MAX_HITS = 6
const MAX_LAW_CHARS = 14_000

/** Reglerna om stöd är alltid med, eftersom nästan alla frågor rör dem. */
function isCore(s: Section): boolean {
  const number = Number.parseInt(s.number)
  return s.chapter === '3' && number >= 2 && (number < 12 || s.number === '12')
}

function quote(law: Law, s: Section, today: IsoDate): string {
  const coming = upcomingVersions(law, s, today).filter((u) => u !== s).map((u) => `\n[Ändras ${u.from}. Ny lydelse: ${u.text}]`).join('')
  const ends = s.until && !coming ? `\n[Upphör att gälla ${s.until}.]` : ''
  const starts = isFuture(s, today) ? ` [NY, gäller först från ${s.from}]` : ''
  return `${sectionLabel(s)} (${s.heading})${starts}\n${s.text}${coming}${ends}`
}

export function instructions(law: Law, today: IsoDate): string {
  const core = currentSections(law, today).filter(isCore).map((s) => quote(law, s, today)).join('\n\n')
  return `Du är ett kollegialt bollplank åt en specialpedagog i svensk skola. Svara på svenska. Dagens datum är ${today}.

Så svarar du:
- Börja med det viktigaste. Håll svaret kort, högst cirka 250 ord om inget annat efterfrågas.
- Ge konkreta förslag som går att pröva i klassrummet, och skilj mellan individ-, grupp- och organisationsnivå när det är relevant.
- Skilj på vad som är observerat, vad som är en hypotes och vad som behöver undersökas. Saknas något avgörande, ställ högst två frågor.
- Säg när forskningsstödet är svagt eller när du är osäker. Hitta aldrig på källor, studier eller paragrafer.
- Ställ aldrig diagnos och föregrip inte beslut. Beslut om stöd fattas enligt skollagen av rektor, eller den som rektorn har delegerat till.
- Åtgärdsprogram, kartläggningar och utvärderingar skrivs i Prorenata, inte här.
- Om användaren skriver ett namn eller något annat som kan peka ut en elev: upprepa det inte, och påminn om att beskriva eleven utan sådana uppgifter.

Så använder du skollagen:
- Hänvisa bara till paragrafer vars text finns i det här samtalet, och skriv dem alltid som ”3 kap. 7 §”.
- Räcker inte lagtexten du har fått, säg det och föreslå ett sökord på sidan Skollagen.
- Skilj på vad lagen säger och vad som är din tolkning. Nämn beslutade ändringar som snart börjar gälla när de påverkar svaret.
- Skollagen är inte allt: skolförordningen, läroplanen och Skolverkets allmänna råd kan också styra, och dem har du inte tillgång till här.

Formatera med korta stycken, punktlistor och fetstil. Använd inte tabeller.

Skollag (2010:800), i lydelse till och med SFS ${law.amendedThrough}. Regler om stöd:

${core}`
}

/** Rena metodfrågor får ingen extra lagtext. Ord som ”undersöka” skulle annars ge regler om väskor. */
const ABOUT_RULES = /§|\bkap\b|paragraf|skollag|\blag(?:en|krav|stöd)?\b|\bregel|\bregler|\brätt(?:en|ighet\p{L}*)?\s+(?:till|att)|\bmåste\b|\bskyldig|\bkräv|\bkrav\b|\bgäller\b|\bbeslut|\bbestäm|\böverklag|\banmäl|\bfår\s+(?:jag|vi|man|skolan|rektor\p{L}*|en)\b|\btystnadsplikt|\bsekretess/iu

/** Frågan, med ärendet och de paragrafer som orden i frågan pekar på. */
export function composeQuestion(question: string, context: string, law: Law, today: IsoDate): string {
  const hits = ABOUT_RULES.test(question) ? searchLaw(currentSections(law, today), question, 'any').filter((s) => !isCore(s)).slice(0, MAX_HITS) : []
  let size = 0
  const quotes = hits.map((s) => quote(law, s, today)).filter((q) => (size += q.length) <= MAX_LAW_CHARS)
  return [
    context && `<ärende>\n${context}\n</ärende>`,
    quotes.length && `<skollagen sökträffar="kan vara ovidkommande">\n${quotes.join('\n\n')}\n</skollagen>`,
    question,
  ].filter(Boolean).join('\n\n')
}

/** Det som får följa med från ett ärende. Elevens benämning, ärendenummer och anteckningar stannar i appen. */
export function caseContext(item: CaseItem, interventions: Intervention[], students: Student[]): string {
  const aliases = students.map((s) => s.alias.trim()).filter(Boolean).sort((a, b) => b.length - a.length)
  const hide = (text: string) => aliases.reduce((t, a) => t.replaceAll(new RegExp(`(?<![\\p{L}\\d])${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'giu'), 'eleven'), text)
  const own = interventions.filter((i) => i.caseId === item.id)
  return [
    `Rubrik: ${hide(item.title)}`,
    `Gäller: ${item.area}`,
    item.grade && `Årskurs eller grupp: ${hide(item.grade)}`,
    item.next && `Planerat nästa steg: ${hide(item.next)}`,
    ...own.map((i) => `Insats (${i.status.toLowerCase()}): ${hide(i.title)}`),
  ].filter(Boolean).join('\n')
}

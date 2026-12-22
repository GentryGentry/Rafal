import { addDays, toIsoDate } from './dates'
import type { CaseItem } from './types'

type SeedCase = Omit<CaseItem, 'updatedAt' | 'followUpDate'> & { updatedDaysAgo: number; followUpInDays: number | null }

// Fiktiva exempel. Datum räknas relativt till idag så att demon alltid visar försenade och kommande uppföljningar.
const seed: SeedCase[] = [
  { id: 'SP-024', title: 'Pedagogisk kartläggning', area: 'Kartläggning', grade: 'Årskurs 5', status: 'Pågår', priority: 'Hög', owner: 'Jag', updatedDaysAgo: 0, followUpInDays: 5, next: 'Komplettera observationer i matematik', phase: 2, notes: 'Fiktivt exempel. Kartläggningen behöver belysa när undervisningssituationen fungerar bäst och vilka stödstrukturer som redan prövats.', questions: ['I vilka situationer kommer eleven lättast igång?', 'Hur ges instruktioner – muntligt, skriftligt eller visuellt?', 'Vilka skillnader syns mellan ämnen och lärmiljöer?'] },
  { id: 'SP-023', title: 'Uppföljning av stödinsatser', area: 'Stödinsatser', grade: 'Årskurs 3', status: 'Behöver följas upp', priority: 'Hög', owner: 'Jag', updatedDaysAgo: 1, followUpInDays: -2, next: 'Samla in lärarens uppföljning', phase: 6, notes: 'Fiktivt exempel. Följ upp både om insatserna genomförts och vilken effekt de haft för elevens lärande och delaktighet.', questions: ['Har insatserna genomförts enligt plan?', 'Vilka tecken på utveckling kan beskrivas?', 'Behöver omfattning eller utformning justeras?'] },
  { id: 'SP-022', title: 'Läs- och skrivutveckling', area: 'Läs och skriv', grade: 'Årskurs 2', status: 'Väntar på underlag', priority: 'Normal', owner: 'Jag', updatedDaysAgo: 9, followUpInDays: 12, next: 'Ta del av pedagogiskt underlag', phase: 1, notes: 'Fiktivt exempel. Samla underlag om avkodning, läsflyt, språkförståelse, stavning och skrivande.', questions: ['Vad visar underlagen om avkodning och läsflyt?', 'Hur ser elevens språkförståelse och ordförråd ut?', 'Vilken undervisning har eleven fått möjlighet att delta i?'] },
  { id: 'SP-021', title: 'Handledningssamtal – tillgänglig undervisning', area: 'Handledning', grade: 'Arbetslag 4–6', status: 'Pågår', priority: 'Normal', owner: 'Jag', updatedDaysAgo: 10, followUpInDays: 1, next: 'Förbered öppna reflektionsfrågor', phase: 3, notes: 'Fiktivt exempel. Samtalet ska undersöka samspelet mellan elev, undervisning och lärmiljö utan att lägga problemet enbart på individen.', questions: ['När fungerar undervisningen som bäst för gruppen?', 'Vilka delar av upplägget kan göras tydligare?', 'Vilket litet test kan arbetslaget genomföra till nästa träff?'] },
  { id: 'SP-020', title: 'Elevhälsomöte – pedagogiskt underlag', area: 'Elevhälsa', grade: 'Årskurs 7', status: 'Pågår', priority: 'Låg', owner: 'Jag', updatedDaysAgo: 11, followUpInDays: 30, next: 'Färdigställ mötesagenda', phase: 2, notes: 'Fiktivt exempel. Håll isär observationer, hypoteser, beslut och ansvariga aktiviteter.', questions: ['Vilken frågeställning behöver mötet besvara?', 'Vilket underlag är relevant och proportionerligt?', 'Vem ansvarar för respektive nästa steg?'] },
  { id: 'SP-019', title: 'Matematisk kunskapskartläggning', area: 'Matematik', grade: 'Årskurs 4', status: 'Pågår', priority: 'Normal', owner: 'Jag', updatedDaysAgo: 12, followUpInDays: null, next: 'Analysera strategier och begreppsförståelse', phase: 2, notes: 'Fiktivt exempel. Undersök taluppfattning, strategier, begrepp, procedurer och problemlösning.', questions: ['Vilka strategier använder eleven spontant?', 'Vilka begrepp verkar säkra respektive osäkra?', 'Hur påverkar representationer och konkret material?'] },
]

export function createSeedCases(now: Date = new Date()): CaseItem[] {
  return seed.map(({ updatedDaysAgo, followUpInDays, ...rest }) => ({
    ...rest,
    updatedAt: addDays(now, -updatedDaysAgo).toISOString(),
    followUpDate: followUpInDays === null ? null : toIsoDate(addDays(now, followUpInDays)),
  }))
}

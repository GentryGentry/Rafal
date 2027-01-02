import { addDays, toIsoDate } from './dates'
import { LOCAL_OWNERSHIP, type CaseItem, type Workspace } from './types'

type SeedCase = Omit<CaseItem, 'updatedAt' | 'followUpDate' | 'studentId' | 'orgId' | 'ownerId' | 'questionsDone'> & { updatedDaysAgo: number; followUpInDays: number | null }

// Fiktiva exempel. Datum räknas relativt till idag så att demon alltid visar försenade och kommande uppföljningar.
const seed: SeedCase[] = [
  { id: 'SP-024', title: 'Pedagogisk kartläggning', area: 'Kartläggning', grade: 'Årskurs 5', status: 'Pågår', priority: 'Hög', owner: 'Jag', updatedDaysAgo: 0, followUpInDays: 5, next: 'Komplettera observationer i matematik', phase: 0, notes: 'Fiktivt exempel. Kartläggningen behöver belysa när undervisningssituationen fungerar bäst och vilka stödstrukturer som redan prövats.', questions: ['I vilka situationer kommer eleven lättast igång?', 'Hur ges instruktioner – muntligt, skriftligt eller visuellt?', 'Vilka skillnader syns mellan ämnen och lärmiljöer?'] },
  { id: 'SP-023', title: 'Uppföljning av stödinsatser', area: 'Stödinsatser', grade: 'Årskurs 3', status: 'Pågår', priority: 'Hög', owner: 'Jag', updatedDaysAgo: 1, followUpInDays: -2, next: 'Samla in lärarens uppföljning', phase: 0, notes: 'Fiktivt exempel. Följ upp både om insatserna genomförts och vilken effekt de haft för elevens lärande och delaktighet.', questions: ['Har insatserna genomförts enligt plan?', 'Vilka tecken på utveckling kan beskrivas?', 'Behöver omfattning eller utformning justeras?'] },
  { id: 'SP-022', title: 'Läs- och skrivutveckling', area: 'Läs och skriv', grade: 'Årskurs 2', status: 'Väntar på underlag', priority: 'Normal', owner: 'Jag', updatedDaysAgo: 9, followUpInDays: 12, next: 'Ta del av pedagogiskt underlag', phase: 0, notes: 'Fiktivt exempel. Samla underlag om avkodning, läsflyt, språkförståelse, stavning och skrivande.', questions: ['Vad visar underlagen om avkodning och läsflyt?', 'Hur ser elevens språkförståelse och ordförråd ut?', 'Vilken undervisning har eleven fått möjlighet att delta i?'] },
  { id: 'SP-021', title: 'Handledningssamtal – tillgänglig undervisning', area: 'Handledning', grade: 'Arbetslag 4–6', status: 'Pågår', priority: 'Normal', owner: 'Jag', updatedDaysAgo: 10, followUpInDays: 1, next: 'Förbered öppna reflektionsfrågor', phase: 0, notes: 'Fiktivt exempel. Samtalet ska undersöka samspelet mellan elev, undervisning och lärmiljö utan att lägga problemet enbart på individen.', questions: ['När fungerar undervisningen som bäst för gruppen?', 'Vilka delar av upplägget kan göras tydligare?', 'Vilket litet test kan arbetslaget genomföra till nästa träff?'] },
  { id: 'SP-020', title: 'Elevhälsomöte – pedagogiskt underlag', area: 'Elevhälsa', grade: 'Årskurs 7', status: 'Pågår', priority: 'Låg', owner: 'Jag', updatedDaysAgo: 11, followUpInDays: 30, next: 'Färdigställ mötesagenda', phase: 0, notes: 'Fiktivt exempel. Håll isär observationer, hypoteser, beslut och ansvariga aktiviteter.', questions: ['Vilken frågeställning behöver mötet besvara?', 'Vilket underlag är relevant och proportionerligt?', 'Vem ansvarar för respektive nästa steg?'] },
  { id: 'SP-019', title: 'Matematisk kunskapskartläggning', area: 'Matematik', grade: 'Årskurs 4', status: 'Pågår', priority: 'Normal', owner: 'Jag', updatedDaysAgo: 12, followUpInDays: null, next: 'Analysera strategier och begreppsförståelse', phase: 0, notes: 'Fiktivt exempel. Undersök taluppfattning, strategier, begrepp, procedurer och problemlösning.', questions: ['Vilka strategier använder eleven spontant?', 'Vilka begrepp verkar säkra respektive osäkra?', 'Hur påverkar representationer och konkret material?'] },
]

const caseStudent: Record<string, string> = { 'SP-024': 'demo-elev-c', 'SP-023': 'demo-elev-a', 'SP-022': 'demo-elev-b', 'SP-020': 'demo-elev-d', 'SP-019': 'demo-elev-e' }

export function createSeedCases(now: Date = new Date()): CaseItem[] {
  return seed.map(({ updatedDaysAgo, followUpInDays, ...rest }) => ({
    ...rest,
    ...LOCAL_OWNERSHIP,
    questionsDone: [],
    studentId: caseStudent[rest.id] ?? null,
    updatedAt: addDays(now, -updatedDaysAgo).toISOString(),
    followUpDate: followUpInDays === null ? null : toIsoDate(addDays(now, followUpInDays)),
  }))
}

export function createSeedWorkspace(now: Date = new Date()): Workspace {
  const day = (n: number) => toIsoDate(addDays(now, n))
  const base = (id: string) => ({ ...LOCAL_OWNERSHIP, id, createdAt: addDays(now, -70).toISOString(), updatedAt: now.toISOString() })
  const student = (letter: string, grade: string, currentState = '', strengths = '') => ({ ...base(`demo-elev-${letter}`), alias: `Elev ${letter.toUpperCase()}`, grade, developmentAreas: [], strengths, currentState, archived: false })
  return {
    cases: createSeedCases(now),
    students: [
      student('a', 'Årskurs 3', 'Tappar långa instruktioner. Behöver tid för att komma igång.', 'Arbetar bra i par och med bildstöd.'), student('b', 'Årskurs 2'), student('c', 'Årskurs 5', 'Lämnar textuppgifter i matematik tomma. Ber sällan om hjälp.', 'Räknar säkert när uppgiften läses upp. Förklarar gärna muntligt.'), student('d', 'Årskurs 7'), student('e', 'Årskurs 4'), student('f', 'Årskurs 6'),
    ],
    goals: [],
    measurements: [],
    interventions: [
      { ...base('demo-insats-1'), title: 'Upprepad läsning', purpose: '', frequency: '', scope: { level: 'Individ', studentId: 'demo-elev-a' }, status: 'Pågår', responsible: 'Jag', startDate: day(-42), followUpDate: day(6), caseId: 'SP-023', goalIds: [], sessions: [], evaluations: [] },
      { ...base('demo-insats-2'), title: 'Läsgrupp med gemensam text', purpose: '', frequency: '', scope: { level: 'Grupp', group: 'Årskurs 2, läsgrupp', studentIds: ['demo-elev-b'] }, status: 'Planerad', responsible: 'Jag', startDate: day(10), followUpDate: day(52), caseId: 'SP-022', goalIds: [], sessions: [], evaluations: [] },
      { ...base('demo-insats-3'), title: 'Tydlig lektionsstruktur', purpose: '', frequency: '', scope: { level: 'Organisation', unit: 'Arbetslag 4–6' }, status: 'Pågår', responsible: 'Jag', startDate: day(-20), followUpDate: day(20), caseId: 'SP-021', goalIds: [], sessions: [], evaluations: [] },
    ],
    reminders: [
      { ...base('demo-paminnelse-1'), title: 'Boka tid för läsuppföljning', dueDate: day(3), done: false, link: { kind: 'student', id: 'demo-elev-a' } },
    ],
  }
}

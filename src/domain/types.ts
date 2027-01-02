export const STATUSES = ['Pågår', 'Behöver följas upp', 'Väntar på underlag', 'Avslutat'] as const
export type Status = (typeof STATUSES)[number]

/** Statusar man kan välja. "Behöver följas upp" finns kvar på äldre ärenden, men det är datumet som avgör vad som ska följas upp. */
export const CHOOSABLE_STATUSES: readonly Status[] = ['Pågår', 'Väntar på underlag', 'Avslutat']

export const PRIORITIES = ['Hög', 'Normal', 'Låg'] as const
export type Priority = (typeof PRIORITIES)[number]

/** Datum lagras som ISO-sträng (YYYY-MM-DD) så att de går att sortera, jämföra och migrera till en backend. */
export type IsoDate = string

/** Vem posten tillhör. Finns på allt som sparas, så att data kan flyttas till en teamlösning utan ommodellering. */
export type Ownership = { orgId: string; ownerId: string }

/** Används tills inloggning finns. */
export const LOCAL_OWNERSHIP: Ownership = { orgId: 'local-org', ownerId: 'local-user' }

export type CaseItem = Ownership & {
  id: string
  /** Eleven ärendet gäller. null för t.ex. handledning och skolutveckling. */
  studentId: string | null
  title: string
  area: string
  grade: string
  status: Status
  priority: Priority
  /** Ansvarig person som text. Vem som äger posten i systemet står i ownerId. */
  owner: string
  /** Senast ändrad, ISO-tidsstämpel. */
  updatedAt: string
  /** Planerad uppföljning/utvärdering. Driver påminnelser på dashboarden. */
  followUpDate: IsoDate | null
  next: string
  phase: number
  notes: string
  questions: string[]
  /** Reflektionsfrågor som är avbockade, som text så att de tål att listan ändras. */
  questionsDone: string[]
}

/** Vad som händer när något är gjort: ett nytt datum, eller null när det är helt klart. Anteckningen är frivillig. */
export type FollowUp = { note: string; next: string; nextDate: IsoDate | null }

export const STAGES = [
  'Signal',
  'Inledande analys',
  'Kartläggning',
  'Pedagogisk bedömning',
  'Planering av insatser',
  'Genomförande',
  'Uppföljning',
  'Utvärdering',
] as const

/** Fält som alla poster utom ärenden delar. Tidsstämplar är ISO. */
export type RecordBase = Ownership & { id: string; createdAt: string; updatedAt: string }

/*
 * Elevens currentState (Behov) och strengths är korta stödord till prompten i prompt.ts.
 * Utvecklingsområden, mål, mättillfällen, syfte, tillfällen, utvärderingar och ärendets steg dokumenteras i Prorenata.
 * Fälten finns kvar här för att det som redan är sparat ska kunna läsas (se EarlierData.tsx). Inget nytt skrivs i dem.
 */

export type Student = RecordBase & {
  /** Avidentifierad benämning, t.ex. "Elev A". Aldrig namn eller personnummer i prototypen. */
  alias: string
  grade: string
  developmentAreas: string[]
  strengths: string
  currentState: string
  archived: boolean
}

export const GOAL_STATUSES = ['Aktivt', 'Uppnått', 'Avslutat'] as const
export type GoalStatus = (typeof GOAL_STATUSES)[number]

/** Målet kan vara lägre än nuläget (t.ex. färre fel), så riktningen avgörs av baseline och target. */
export type GoalMetric = { unit: string; baseline: number; target: number }

export type Goal = RecordBase & {
  studentId: string
  area: string
  description: string
  status: GoalStatus
  targetDate: IsoDate | null
  /** null när målet följs med beskrivningar i stället för siffror. */
  metric: GoalMetric | null
}

export type Measurement = RecordBase & {
  goalId: string
  date: IsoDate
  /** null när mättillfället bara är en beskrivning. */
  value: number | null
  /** Vad som observerades, inte tolkningen av det. */
  observation: string
}

export const INTERVENTION_LEVELS = ['Individ', 'Grupp', 'Organisation'] as const
export type InterventionLevel = (typeof INTERVENTION_LEVELS)[number]

/** Nivån avgör vem insatsen gäller, så att t.ex. en individinsats utan elev inte går att skapa. */
export type InterventionScope =
  | { level: 'Individ'; studentId: string }
  | { level: 'Grupp'; group: string; studentIds: string[] }
  | { level: 'Organisation'; unit: string }

export const INTERVENTION_STATUSES = ['Planerad', 'Pågår', 'Avslutad'] as const
export type InterventionStatus = (typeof INTERVENTION_STATUSES)[number]

export const FIDELITIES = ['Enligt plan', 'Delvis', 'Inte genomförd'] as const
export const DECISIONS = ['Fortsätt', 'Justera', 'Avsluta'] as const

/** Genomförande och effekt hålls isär: en insats som inte genomförts säger inget om effekten. */
export type Evaluation = {
  date: IsoDate
  fidelity: (typeof FIDELITIES)[number]
  effect: string
  decision: (typeof DECISIONS)[number]
}

/** Ett planerat tillfälle: blev det av eller inte? Underlaget för att bedöma genomförandet. */
export type Session = { id: string; date: IsoDate; done: boolean; note: string }

export type Intervention = RecordBase & {
  title: string
  purpose: string
  /** Omfattning i klartext, t.ex. "3 pass i veckan, 15 minuter". */
  frequency: string
  scope: InterventionScope
  status: InterventionStatus
  responsible: string
  startDate: IsoDate | null
  followUpDate: IsoDate | null
  caseId: string | null
  goalIds: string[]
  sessions: Session[]
  evaluations: Evaluation[]
}

export type ReminderLink = { kind: 'case' | 'student' | 'intervention'; id: string }

/**
 * Egna påminnelser. Uppföljningar av ärenden och insatser sparas inte här utan räknas fram
 * ur deras datum (se reminders.ts), annars kan påminnelsen och datumet säga olika saker.
 */
export type Reminder = RecordBase & {
  title: string
  dueDate: IsoDate
  done: boolean
  link: ReminderLink | null
}

export type Workspace = {
  cases: CaseItem[]
  students: Student[]
  goals: Goal[]
  measurements: Measurement[]
  interventions: Intervention[]
  reminders: Reminder[]
}

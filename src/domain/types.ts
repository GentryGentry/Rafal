export const STATUSES = ['Pågår', 'Behöver följas upp', 'Väntar på underlag', 'Avslutat'] as const
export type Status = (typeof STATUSES)[number]

export const PRIORITIES = ['Hög', 'Normal', 'Låg'] as const
export type Priority = (typeof PRIORITIES)[number]

/** Datum lagras som ISO-sträng (YYYY-MM-DD) så att de går att sortera, jämföra och migrera till en backend. */
export type IsoDate = string

export type CaseItem = {
  id: string
  title: string
  area: string
  grade: string
  status: Status
  priority: Priority
  owner: string
  /** Senast ändrad, ISO-tidsstämpel. */
  updatedAt: string
  /** Planerad uppföljning/utvärdering. Driver påminnelser på dashboarden. */
  followUpDate: IsoDate | null
  next: string
  phase: number
  notes: string
  questions: string[]
}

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

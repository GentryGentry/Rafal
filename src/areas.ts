import type { LucideIcon } from 'lucide-react'
import { BookOpen, Calculator, FileSearch, HeartHandshake, LifeBuoy, MessageCircle } from 'lucide-react'

export type Area = {
  name: string
  icon: LucideIcon
  desc: string
}

/** Området har en egen sida för insatser, utöver sina ärenden. */
export const INTERVENTION_AREA = 'Stödinsatser'

/** Bara områden som går att använda. Materialbank, Skolutveckling och Dokument läggs till när de har innehåll. */
export const AREAS: Area[] = [
  { name: 'Kartläggning', icon: FileSearch, desc: 'Pedagogiska kartläggningar och utredningar' },
  { name: INTERVENTION_AREA, icon: LifeBuoy, desc: 'Extra anpassningar, särskilt stöd och uppföljning' },
  { name: 'Handledning', icon: MessageCircle, desc: 'Lärarsamtal och kollegial handledning' },
  { name: 'Läs och skriv', icon: BookOpen, desc: 'Avkodning, läsflyt, språk och skrivutveckling' },
  { name: 'Matematik', icon: Calculator, desc: 'Kunskapskartläggning och analys' },
  { name: 'Elevhälsa', icon: HeartHandshake, desc: 'Möten, agendor och uppföljningar' },
]

/** Sidan med hjälp, säkerhetskopia och exempeldata. */
export const HELP = 'Hjälp och data'

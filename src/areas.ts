import type { LucideIcon } from 'lucide-react'
import {
  BookMarked, BookOpen, Calculator, ClipboardCheck, ClipboardList, FileText,
  GraduationCap, HeartHandshake, MessageCircle,
} from 'lucide-react'

export type Area = {
  name: string
  icon: LucideIcon
  desc: string
  /** 'cases' = arbetsområde som har ärenden. 'library' = innehållsmodul som ännu inte är byggd. */
  kind: 'cases' | 'library'
}

/** Området har en egen sida för insatser, utöver sina ärenden. */
export const INTERVENTION_AREA = 'Stödinsatser'

export const AREAS: Area[] = [
  { name: 'Kartläggning', icon: ClipboardList, desc: 'Pedagogiska kartläggningar och utredningar', kind: 'cases' },
  { name: INTERVENTION_AREA, icon: ClipboardCheck, desc: 'Extra anpassningar, särskilt stöd och uppföljning', kind: 'cases' },
  { name: 'Handledning', icon: MessageCircle, desc: 'Lärarsamtal och kollegial handledning', kind: 'cases' },
  { name: 'Läs och skriv', icon: BookOpen, desc: 'Avkodning, läsflyt, språk och skrivutveckling', kind: 'cases' },
  { name: 'Matematik', icon: Calculator, desc: 'Kunskapskartläggning och analys', kind: 'cases' },
  { name: 'Elevhälsa', icon: HeartHandshake, desc: 'Möten, agendor och uppföljningar', kind: 'cases' },
  { name: 'Materialbank', icon: BookMarked, desc: 'Pedagogiskt material och visuellt stöd', kind: 'library' },
  { name: 'Skolutveckling', icon: GraduationCap, desc: 'Lärmiljöer och systematiskt kvalitetsarbete', kind: 'library' },
  { name: 'Dokument', icon: FileText, desc: 'Dokumentation, mallar och administration', kind: 'library' },
]

export const CASE_AREAS = AREAS.filter((a) => a.kind === 'cases')

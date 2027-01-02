import { ASSISTANT, HELP, INTERVENTIONS, LAW } from './areas'
import type { ReminderLink } from './domain/types'

/** Sidan i menyn, och de poster som är öppnade ovanpå den. */
export type Route = { nav: string; trail: ReminderLink[] }

export const HOME = 'Översikt'
const PAGES = [HOME, 'Kalender', 'Elever', 'Ärenden', INTERVENTIONS, ASSISTANT, LAW, HELP]
const KINDS = { case: 'arende', student: 'elev', intervention: 'insats' } as const

function slug(label: string): string {
  return label.toLowerCase().replace(/[åä]/g, 'a').replaceAll('ö', 'o').replaceAll(' ', '-')
}

/** Adressen innehåller bara id:n, aldrig rubriker eller elevtext, eftersom den hamnar i webbläsarens historik. */
export function toHash({ nav, trail }: Route): string {
  return `#/${[slug(nav), ...trail.flatMap((l) => [KINDS[l.kind], encodeURIComponent(l.id)])].join('/')}`
}

/** Okända adresser leder till översikten i stället för ett fel. */
export function parseHash(hash: string): Route {
  const [page = '', ...rest] = hash.replace(/^#\/?/, '').split('/')
  const nav = PAGES.find((p) => slug(p) === page)
  if (!nav) return { nav: HOME, trail: [] }
  const trail: ReminderLink[] = []
  for (let i = 0; i + 1 < rest.length; i += 2) {
    const kind = (Object.keys(KINDS) as ReminderLink['kind'][]).find((k) => KINDS[k] === rest[i])
    if (!kind) break
    try {
      trail.push({ kind, id: decodeURIComponent(rest[i + 1]) })
    } catch {
      break
    }
  }
  return { nav, trail }
}

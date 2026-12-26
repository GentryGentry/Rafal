import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { parseHash, toHash, type Route } from './routing'

type Entry = { key: string; /** Adressen man kom ifrån, om den finns i historiken. */ from: string | null }

const entry = (): Entry | null => (typeof history.state?.key === 'string' ? history.state : null)

/** Historiken kan vara spärrad när appen visas inbäddad. Då fungerar appen ändå, men utan bakåtknapp. */
function writeHistory(method: 'pushState' | 'replaceState', state: Entry, hash: string) {
  try {
    history[method](state, '', hash)
  } catch {
    // Vyn styrs av React-state, så inget mer behövs.
  }
}

/** Var i appen man är, i takt med webbläsarens historik. Nya sidor börjar högst upp, bakåt återställer läget. */
export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash))
  const scrolls = useRef(new Map<string, number>())
  const key = useRef('')
  const target = useRef<number | null>(null)
  const count = useRef(0)

  useEffect(() => {
    try { history.scrollRestoration = 'manual' } catch { /* se writeHistory */ }
    if (!entry()) writeHistory('replaceState', { key: 'start', from: null }, toHash(parseHash(location.hash)))
    key.current = entry()?.key ?? 'start'

    function onPop() {
      // Fält som sparas när de lämnas ska hinna spara innan sidan byts.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      scrolls.current.set(key.current, window.scrollY)
      key.current = entry()?.key ?? ''
      target.current = scrolls.current.get(key.current) ?? 0
      setRoute(parseHash(location.hash))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useLayoutEffect(() => {
    if (target.current === null) return
    window.scrollTo(0, target.current)
    target.current = null
    // Knappen man tryckte på är borta. Utan detta börjar tangentbordet om från sidans början.
    if (document.activeElement === document.body) document.querySelector('main')?.focus({ preventScroll: true })
  }, [route])

  const go = useCallback((next: Route) => {
    const from = toHash(route)
    const hash = toHash(next)
    if (hash === from) { window.scrollTo(0, 0); return }
    scrolls.current.set(key.current, window.scrollY)
    key.current = `${Date.now()}-${count.current++}`
    writeHistory('pushState', { key: key.current, from }, hash)
    target.current = 0
    setRoute(next)
  }, [route])

  /** Stänger den öppna posten. Kom man från sidan under går vi bakåt i historiken, så att rullningen återställs. */
  const back = useCallback(() => {
    const parent = { ...route, trail: route.trail.slice(0, -1) }
    if (entry()?.from === toHash(parent)) history.back()
    else go(parent)
  }, [route, go])

  return { route, go, back }
}

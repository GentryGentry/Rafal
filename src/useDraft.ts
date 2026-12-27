import { useState } from 'react'

const PREFIX = 'sph-draft:'

/** Påbörjad text som överlever sidbyte och omladdning, men inte att fliken stängs. */
export function useDraft(key: string): [string, (text: string) => void] {
  const [text, setText] = useState(() => {
    try { return sessionStorage.getItem(PREFIX + key) ?? '' } catch { return '' }
  })
  function update(next: string) {
    setText(next)
    try {
      if (next) sessionStorage.setItem(PREFIX + key, next)
      else sessionStorage.removeItem(PREFIX + key)
    } catch {
      // Utan lagring finns texten kvar så länge sidan är öppen.
    }
  }
  return [text, update]
}

export function clearDrafts() {
  try {
    Object.keys(sessionStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => sessionStorage.removeItem(k))
  } catch {
    // Inget sparat, inget att ta bort.
  }
}

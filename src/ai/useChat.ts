import { useCallback, useEffect, useRef, useState } from 'react'
import { composeQuestion, instructions, type ChatTurn } from '../domain/assistant'
import { toIsoDate } from '../domain/dates'
import type { Law } from '../domain/law'
import { BadKeyError, ChatError, claudeAccount, insideClaude, ownKey, readKey, storeKey, type Ask } from './provider'

export type Connection = 'checking' | 'claude' | 'key' | 'none' | 'unavailable'

/** Samtalet finns bara i minnet. Det sparas inte och försvinner när sidan stängs. */
export function useChat(law: Law) {
  const [turns, setTurns] = useState<ChatTurn[]>([])
  /** Svaret som håller på att skrivas. null när inget är på gång. */
  const [partial, setPartial] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [cut, setCut] = useState(false)
  const [connection, setConnection] = useState<Connection>(() => (insideClaude() ? 'checking' : readKey() ? 'key' : 'none'))
  const ask = useRef<Ask | null>(null)
  const running = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!insideClaude()) return
    let current = true
    claudeAccount().catch(() => null).then((found) => {
      if (!current) return
      ask.current = found
      setConnection(found ? 'claude' : 'unavailable')
    })
    return () => { current = false }
  }, [])

  const run = useCallback(async (history: ChatTurn[]) => {
    const answer = ask.current ?? ownKey(readKey())
    const control = new AbortController()
    running.current = control
    setTurns(history); setPartial(''); setError(''); setCut(false)
    let text = ''
    const keep = () => { if (text.trim()) setTurns([...history, { role: 'assistant', text, sent: text }]) }
    try {
      const result = await answer({ system: instructions(law, toIsoDate(new Date())), turns: history, signal: control.signal, onText: (t) => { text = t; if (running.current === control) setPartial(t) } })
      if (running.current !== control) return
      text = result.text
      keep(); setCut(result.cut)
    } catch (e) {
      if (running.current !== control) return
      if (control.signal.aborted) keep()
      else {
        if (e instanceof BadKeyError) { storeKey(''); setConnection('none') }
        setError(e instanceof ChatError ? e.message : 'Svaret kom inte fram. Försök igen.')
      }
    }
    running.current = null
    setPartial(null)
  }, [law])

  return {
    turns, partial, error, cut, connection,
    send: (question: string, context: string) => void run([...turns, { role: 'user', text: question, sent: composeQuestion(question, context, law, toIsoDate(new Date())) }]),
    /** Ställer den senaste frågan igen efter ett fel. */
    retry: () => void run(turns),
    stop: () => running.current?.abort(),
    reset: () => {
      const control = running.current
      running.current = null
      control?.abort()
      setTurns([]); setPartial(null); setError(''); setCut(false)
    },
    connect: (key: string) => { const ok = storeKey(key.trim()); setConnection(ok && key.trim() ? 'key' : 'none'); setError(ok ? '' : 'Webbläsaren kunde inte spara nyckeln.') },
  }
}

export type Chat = ReturnType<typeof useChat>

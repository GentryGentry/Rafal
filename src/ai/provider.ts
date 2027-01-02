import Anthropic from '@anthropic-ai/sdk'
import type { ChatTurn } from '../domain/assistant'

export const MODEL = 'claude-opus-5-6'
const KEY = 'dash-ai-nyckel'

/** Fel med en text som går att visa för användaren. */
export class ChatError extends Error {}
export class BadKeyError extends ChatError {}

type Request = { system: string; turns: ChatTurn[]; signal: AbortSignal; onText: (text: string) => void }
/** Returnerar hela svaret. cut: svaret tog slut i förtid. */
export type Ask = (request: Request) => Promise<{ text: string; cut: boolean }>

type Sample = (
  input: { role: 'user' | 'assistant'; content: string }[],
  options: { cache: false; signal: AbortSignal; onText: (update: { text: string }) => void },
) => Promise<{ text: string; truncated: boolean }>

declare global {
  interface Window { claude?: { use: (name: string) => Promise<unknown> } }
}

/** Sant när appen visas inne i Claude. Där är egna nätanrop blockerade, och frågorna går via kontot som är inloggat. */
export const insideClaude = () => typeof window.claude?.use === 'function'

const SAMPLE_ERRORS: Record<string, string> = {
  not_granted: 'Du har inte tillåtit att appen använder Claude. Ladda om sidan för att få frågan igen.',
  sampling_disabled: 'Claude är inte tillgängligt för det här kontot.',
  rate_limited: 'Gränsen för hur mycket du kan fråga är nådd. Vänta en stund och försök igen.',
  session_expired: 'Du behöver logga in i Claude igen.',
  refused: 'Claude svarade inte på den här frågan. Försök att formulera om den.',
  prompt_too_large: 'Samtalet är för långt. Börja en ny chatt.',
}

export async function claudeAccount(): Promise<Ask | null> {
  const sample = (await window.claude?.use('sample')) as Sample | null | undefined
  if (!sample) return null
  return async ({ system, turns, signal, onText }) => {
    try {
      const { text, truncated } = await sample(
        [{ role: 'user', content: system }, ...turns.map((t) => ({ role: t.role, content: t.sent }))],
        { cache: false, signal, onText: (u) => onText(u.text) },
      )
      return { text, cut: truncated }
    } catch (e) {
      const code = String((e as { code?: unknown } | null)?.code)
      throw new ChatError(SAMPLE_ERRORS[code] ?? 'Svaret kom inte fram. Försök igen.')
    }
  }
}

export function readKey(): string {
  try { return localStorage.getItem(KEY) ?? '' } catch { return '' }
}

/** Nyckeln ligger utanför arbetsytan, så att den aldrig följer med i en säkerhetskopia. */
export function storeKey(key: string): boolean {
  try {
    if (key) localStorage.setItem(KEY, key)
    else localStorage.removeItem(KEY)
    return true
  } catch {
    return false
  }
}

export function ownKey(apiKey: string): Ask {
  // Nyckeln tillhör den som använder appen och finns bara i dennes webbläsare.
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
  return async ({ system, turns, signal, onText }) => {
    try {
      const stream = client.beta.messages.stream({
        model: MODEL,
        max_tokens: 16_000,
        output_config: { effort: 'medium' },
        // Nekar modellen av säkerhetsskäl får en annan modell försöka.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
        messages: turns.map((t) => ({ role: t.role, content: t.sent })),
      }, { signal })
      let text = ''
      stream.on('text', (delta) => { text += delta; onText(text) })
      const message = await stream.finalMessage()
      if (message.stop_reason === 'refusal' || !text.trim()) throw new ChatError(SAMPLE_ERRORS.refused)
      return { text, cut: message.stop_reason === 'max_tokens' }
    } catch (e) {
      if (e instanceof ChatError) throw e
      if (e instanceof Anthropic.AuthenticationError) throw new BadKeyError('Nyckeln godkändes inte. Kontrollera att hela nyckeln kom med.')
      if (e instanceof Anthropic.PermissionDeniedError) throw new BadKeyError('Nyckeln har inte behörighet att använda modellen.')
      if (e instanceof Anthropic.RateLimitError) throw new ChatError('För många frågor på kort tid. Vänta en stund och försök igen.')
      if (e instanceof Anthropic.BadRequestError && /credit|billing/i.test(e.message)) throw new ChatError('Kontot som nyckeln hör till saknar pengar. Fyll på i Claude Console.')
      if (e instanceof Anthropic.APIConnectionError) throw new ChatError('Ingen kontakt med AI-tjänsten. Kontrollera nätet och försök igen.')
      throw new ChatError('Svaret kom inte fram. Försök igen.')
    }
  }
}

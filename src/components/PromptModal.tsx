import { useState } from 'react'
import { Copy, ExternalLink, RotateCcw, ShieldCheck } from 'lucide-react'
import { copyText } from '../clipboard'
import { composePrompt, HELP_CHOICES, type HelpId } from '../domain/prompt'
import { containsPersonalNumber } from '../domain/students'
import { Modal } from './Modal'
import { PersonalNumberError } from './ui'

type Props = { eyebrow: string; summary: string; onClose: () => void; onNotify: (text: string) => void }

/** Sammanställningen går att ändra innan den kopieras. Ändringarna rör bara prompten, inte det som är sparat. */
export function PromptModal({ eyebrow, summary, onClose, onNotify }: Props) {
  const [help, setHelp] = useState<HelpId>('insatser')
  const [question, setQuestion] = useState('')
  const [text, setText] = useState(summary)
  const [failed, setFailed] = useState(false)
  const prompt = composePrompt(help, question, text)
  const personalNumber = containsPersonalNumber(prompt)

  async function copy(open: boolean) {
    if (!(await copyText(prompt))) { setFailed(true); return }
    if (open) window.open('https://chatgpt.com/', '_blank', 'noopener')
    onNotify('Prompten är kopierad. Klistra in den i ChatGPT.')
    onClose()
  }

  return (
    <Modal eyebrow={eyebrow} title="Prompt till ChatGPT" submitLabel={<><ExternalLink size={14} /> Kopiera och öppna ChatGPT</>} disabled={personalNumber || !text.trim()} keepsDraft={false} onClose={onClose} onSubmit={() => void copy(true)}>
      <label>Vad vill du ha hjälp med?
        <select autoFocus value={help} onChange={(e) => setHelp(e.target.value as HelpId)}>{HELP_CHOICES.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}</select>
      </label>
      <label>Egen fråga (frivilligt)<input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ex. Hur får vi igång eleven på morgonen?" /></label>
      <label>Det här följer med<textarea className="prompt-summary" rows={10} value={text} onChange={(e) => setText(e.target.value)} /></label>
      {!/^Behov$/m.test(summary) && <p className="muted">Behov saknas. Fyll i ”Kort om eleven” på elevens sida, så blir svaren mindre allmänna.</p>}
      {text !== summary && <button type="button" className="text-btn" onClick={() => setText(summary)}><RotateCcw size={14} /> Återställ sammanställningen</button>}
      {personalNumber && <PersonalNumberError hint="Ta bort det innan du kopierar." />}
      <div className="privacy-note warn"><ShieldCheck size={16} aria-hidden="true" /><span>Läs igenom först. Elevens benämning är borttagen, men namn, skola eller annat som pekar ut eleven i dina egna texter måste du ta bort själv.</span></div>
      {failed
        ? <label>Webbläsaren stoppade kopieringen. Markera och kopiera själv:<textarea readOnly rows={5} value={prompt} onFocus={(e) => e.target.select()} /></label>
        : <button type="button" className="text-btn" disabled={personalNumber || !text.trim()} onClick={() => void copy(false)}><Copy size={14} /> Bara kopiera</button>}
    </Modal>
  )
}

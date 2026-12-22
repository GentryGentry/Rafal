import { LOCAL_OWNERSHIP, type RecordBase } from './types'

/** crypto.randomUUID saknas utan https, t.ex. när dev-servern öppnas från en mobil i samma nätverk. */
function randomId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Gemensamma fält för en ny post. */
export function newRecord(now: Date = new Date()): RecordBase {
  const stamp = now.toISOString()
  return { ...LOCAL_OWNERSHIP, id: randomId(), createdAt: stamp, updatedAt: stamp }
}

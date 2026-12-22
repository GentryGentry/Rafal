import { describe, expect, it } from 'vitest'
import { buildLensMap, edgeAt } from './lens'

const shape = { width: 100, height: 40, radius: 20, bezel: 10 }
const at = (x: number, y: number) => {
  const i = (y * shape.width + x) * 4
  return [...buildLensMap(shape).slice(i, i + 3)]
}

describe('linskartan', () => {
  it('lämnar mitten obruten och helt matt', () => {
    expect(at(50, 20)).toEqual([128, 128, 255])
  })
  it('bryter inåt vid varje kant', () => {
    expect(at(0, 20)[0]).toBeGreaterThan(200)
    expect(at(99, 20)[0]).toBeLessThan(56)
    expect(at(50, 0)[1]).toBeGreaterThan(200)
    expect(at(50, 39)[1]).toBeLessThan(56)
  })
  it('följer de rundade hörnen', () => {
    expect(edgeAt(1, 1, shape).depth).toBeLessThan(0)
    const corner = edgeAt(8, 8, shape)
    expect(corner.nx).toBeCloseTo(Math.SQRT1_2)
    expect(corner.ny).toBeCloseTo(Math.SQRT1_2)
  })
  it('klarar en radie som är större än halva höjden', () => {
    expect(edgeAt(50, 20, { ...shape, radius: 999 }).depth).toBe(20)
  })
})

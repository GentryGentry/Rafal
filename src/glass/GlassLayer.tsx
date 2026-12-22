import { useEffect, useId, useRef, useState } from 'react'
import { buildLensMap } from './lens'

const BEZEL = 14
const BEND = 30

type Lens = { width: number; height: number; map: string }

/**
 * Bara Chromium ritar SVG-filter i backdrop-filter. Safari ignorerar dem och Firefox godkänner
 * regeln men ritar inget, så @supports räcker inte. Pekskärmar hoppar över linsen för batteriets skull.
 */
function canRefract() {
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands
  return !!brands?.some((b) => b.brand === 'Chromium') && window.matchMedia('(pointer: fine)').matches
}

function renderMap(width: number, height: number, radius: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.putImageData(new ImageData(buildLensMap({ width, height, radius, bezel: BEZEL }), width, height), 0, 0)
  return canvas.toDataURL()
}

/**
 * Glasmaterialet. Läggs som första barn i ett element med klassen "glass".
 * Alla webbläsare får frostat glas via CSS; Chromium får dessutom ljusbrytning i kanten.
 * Stäng av med refract={false} där inget innehåll passerar bakom, då kostar linsen utan att synas.
 */
export function GlassLayer({ refract = true }: { refract?: boolean }) {
  const id = `glass-${useId().replace(/[^\w-]/g, '')}`
  const ref = useRef<HTMLSpanElement>(null)
  const [lens, setLens] = useState<Lens | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !refract || !canRefract()) return
    let frame = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const width = Math.round(el.offsetWidth)
        const height = Math.round(el.offsetHeight)
        if (!width || !height) return
        const map = renderMap(width, height, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0)
        setLens(map ? { width, height, map } : null)
      })
    })
    observer.observe(el)
    return () => { cancelAnimationFrame(frame); observer.disconnect() }
  }, [refract])

  const filter = lens ? `url(#${id})` : undefined
  return (
    <>
      <span ref={ref} aria-hidden="true" className={`glass-layer ${lens ? 'refract' : ''}`} style={filter ? { backdropFilter: filter } : undefined} />
      {lens && (
        <svg className="glass-defs" aria-hidden="true" width="0" height="0">
          <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width={lens.width} height={lens.height} colorInterpolationFilters="sRGB">
            <feImage href={lens.map} x="0" y="0" width={lens.width} height={lens.height} preserveAspectRatio="none" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={BEND} xChannelSelector="R" yChannelSelector="G" result="bent" />
            <feGaussianBlur in="bent" stdDeviation="1.2" result="rim" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="faded" />
            {/* Oskärpan blir halvgenomskinlig mot kanten; gör den täckande så att skarp text inte lyser igenom */}
            <feColorMatrix in="faded" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="soft" />
            <feFlood className="glass-flood" result="tint" />
            <feMerge result="frost"><feMergeNode in="soft" /><feMergeNode in="tint" /></feMerge>
            <feColorMatrix in="map" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0" result="centre" />
            <feComposite in="frost" in2="centre" operator="in" result="body" />
            <feMerge result="glass"><feMergeNode in="rim" /><feMergeNode in="body" /></feMerge>
            <feColorMatrix in="glass" type="saturate" values="1.5" />
          </filter>
        </svg>
      )}
    </>
  )
}

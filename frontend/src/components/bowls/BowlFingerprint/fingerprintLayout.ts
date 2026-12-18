import type { CSSProperties } from 'react'

export type FingerprintVisual = {
  id: number
  order: number
  color: string
  shape: string
  pattern: string
}

const shapes: Record<string, { count: number; width: number; height: number }> = {
  grains: { count: 250, width: 5, height: 2 },
  blocks: { count: 22, width: 12, height: 8.5 },
  blobs: { count: 14, width: 12, height: 10 },
  tokens: { count: 8, width: 8.5, height: 7.5 },
  flakes: { count: 8, width: 7.5, height: 6.2 },
  drizzles: { count: 4, width: 26, height: 5 },
  sparks: { count: 6, width: 7.5, height: 7.5 },
}

const supportedPatterns = new Set(['solid', 'dots', 'stripes', 'grid', 'speckled', 'ring', 'split'])

function hash(value: string) {
  let result = 2166136261
  for (let index = 0; index < value.length; index++) {
    result = Math.imul(result ^ value.charCodeAt(index), 16777619)
  }
  return result >>> 0
}

function makeRandom(seed: number) {
  let value = seed || 1
  return () => {
    value ^= value << 13
    value ^= value >>> 17
    value ^= value << 5
    return (value >>> 0) / 4294967296
  }
}

export function createFingerprintLayout(ingredients: FingerprintVisual[], approvedPatterns: string[]) {
  const visuals = ingredients.map(item => ({
    ...item,
    color: /^--cat-[a-z0-9-]+$/.test(item.color) ? item.color : '',
    shape: Object.hasOwn(shapes, item.shape) ? item.shape : 'blobs',
    pattern: supportedPatterns.has(item.pattern) &&
      (!approvedPatterns.length || approvedPatterns.includes(item.pattern)) ? item.pattern : 'solid',
  })).sort((a, b) => a.order - b.order || a.id - b.id)

  const seed = hash(visuals.map(item => `${item.id}:${item.color}:${item.shape}:${item.pattern}`).join('|'))
  const random = makeRandom(seed)
  const pieces = visuals.flatMap(item => Array.from({ length: shapes[item.shape].count }, () => item))

  // Shuffle before positioning so each category is spread across the bowl.
  for (let index = pieces.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    ;[pieces[index], pieces[other]] = [pieces[other], pieces[index]]
  }

  return pieces.map((piece, index) => {
    const shape = shapes[piece.shape]
    const radius = Math.sqrt((index + 0.5) / pieces.length) * 40
    const angle = index * 2.399963 + (random() - 0.5) * 0.3
    const size = 0.85 + random() * 0.3
    const style = {
      left: `${50 + Math.cos(angle) * radius}%`,
      top: `${50 + Math.sin(angle) * radius}%`,
      width: `${shape.width * size}%`,
      height: `${shape.height * size}%`,
      transform: `translate(-50%, -50%) rotate(${random() * 360}deg)`,
      // Higher category orders sit above earlier layers.
      zIndex: Math.min(2147483647, Math.max(-2147483648, Math.trunc(piece.order))),
      '--piece-color': piece.color ? `var(${piece.color}, var(--color-category-fallback))` : 'var(--color-category-fallback)',
    } as CSSProperties
    return { key: index, shape: piece.shape, pattern: piece.pattern, style }
  })
}

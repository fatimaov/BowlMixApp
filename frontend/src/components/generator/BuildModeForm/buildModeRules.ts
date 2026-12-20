// Composition limits from the BowlMix PRD.
export const buildModeRules: Record<string, { min: number; max: number }> = {
  bases: { min: 1, max: 1 },
  proteins: { min: 1, max: 2 },
  vegetables: { min: 1, max: 3 },
  toppings: { min: 0, max: 2 },
  crunch: { min: 0, max: 1 },
  sauces: { min: 0, max: 2 },
  extras: { min: 0, max: 1 },
}

export function ruleLabel(min: number, max: number) {
  if (!min) return `0–${max} optional`
  return min === max ? `${min} required` : `${min}–${max} required`
}

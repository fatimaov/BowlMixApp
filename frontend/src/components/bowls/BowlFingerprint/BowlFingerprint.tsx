import type { HTMLAttributes } from 'react'

import { useCategories } from '../../../context/categories/useCategories'
import { createFingerprintLayout } from './fingerprintLayout'
import styles from './BowlFingerprint.module.css'

export type FingerprintIngredient = {
  id: number
  visual_pattern: string
  category: { slug: string; color_key?: string; shape_family?: string; sort_order?: number }
}

export type BowlFingerprintProps = HTMLAttributes<HTMLDivElement> & {
  ingredients: FingerprintIngredient[]
}

function BowlFingerprint({ ingredients, className, 'aria-label': label = 'Bowl composition fingerprint', ...props }: BowlFingerprintProps) {
  const { getCategoryBySlug, visualPatterns } = useCategories()
  const visuals = ingredients.map(({ id, category, visual_pattern }) => {
    const metadata = getCategoryBySlug(category.slug)
    return {
      id,
      order: category.sort_order ?? metadata?.sort_order ?? Number.MAX_SAFE_INTEGER,
      color: category.color_key ?? metadata?.color_key ?? '',
      shape: category.shape_family ?? metadata?.shape_family ?? 'blobs',
      pattern: visual_pattern,
    }
  })
  const pieces = createFingerprintLayout(visuals, visualPatterns)

  return (
    <div {...props} className={[styles.bowl, className].filter(Boolean).join(' ')} role="img" aria-label={label}>
      <div className={styles.interior} aria-hidden="true">
        {pieces.map(piece => (
          <span
            key={piece.key}
            className={styles.piece}
            data-shape={piece.shape}
            data-pattern={piece.pattern}
            style={piece.style}
          />
        ))}
      </div>
    </div>
  )
}

export default BowlFingerprint

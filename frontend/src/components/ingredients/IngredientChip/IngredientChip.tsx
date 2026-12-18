import type { CSSProperties, HTMLAttributes } from 'react'

import { useCategories } from '../../../context/categories/useCategories'
import styles from './IngredientChip.module.css'

export type IngredientChipVariant = 'readonly' | 'selected' | 'addable' | 'unavailableSuggestion'

type ChipIngredient = {
  name: string
  category: { slug: string; color_key?: string }
}

export type IngredientChipProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'onClick'> & {
  ingredient: ChipIngredient
  variant?: IngredientChipVariant
  disabled?: boolean
  isUpdating?: boolean
  onAdd?: () => void
  onRemove?: () => void
  onAvailabilityChange?: (available: boolean) => void
}

function IngredientChip({
  ingredient, variant = 'readonly', disabled = false, isUpdating = false,
  onAdd, onRemove, onAvailabilityChange, className, style, ...props
}: IngredientChipProps) {
  const { getCategoryBySlug } = useCategories()
  const colorKey = ingredient.category.color_key ?? getCategoryBySlug(ingredient.category.slug)?.color_key
  const chipStyle = {
    ...style,
    '--chip-accent': colorKey && /^--cat-[a-z0-9-]+$/.test(colorKey)
      ? `var(${colorKey}, var(--color-category-fallback))`
      : 'var(--color-category-fallback)',
  } as CSSProperties
  const classes = [styles.chip, styles[variant], className].filter(Boolean).join(' ')
  const inactive = disabled || isUpdating

  if (variant === 'unavailableSuggestion') {
    return (
      <span {...props} className={classes} style={chipStyle}>
        <span className={styles.unavailableText}>
          <span className={styles.label}>{ingredient.name}</span>
          <span className={styles.caption}>Unavailable</span>
        </span>
        <input
          className={styles.toggle}
          type="checkbox"
          role="switch"
          aria-label={`Make ${ingredient.name} available`}
          checked={false}
          disabled={inactive || !onAvailabilityChange}
          onChange={event => onAvailabilityChange?.(event.currentTarget.checked)}
        />
      </span>
    )
  }

  const action = variant === 'selected' ? onRemove : variant === 'addable' ? onAdd : undefined
  const actionLabel = variant === 'selected' ? 'Remove' : 'Add'

  return (
    <span {...props} className={classes} style={chipStyle}>
      {action && (
        <button
          type="button"
          className={styles.action}
          aria-label={`${actionLabel} ${ingredient.name}`}
          disabled={inactive}
          onClick={action}
        >
          <i className={`bi ${variant === 'selected' ? 'bi-x-lg' : 'bi-plus-circle'}`} aria-hidden="true" />
        </button>
      )}
      <span className={styles.label}>{ingredient.name}</span>
    </span>
  )
}

export default IngredientChip

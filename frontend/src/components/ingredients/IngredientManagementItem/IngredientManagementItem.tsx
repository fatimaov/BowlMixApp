import type { CSSProperties } from 'react'
import AvailabilitySwitch from '../../AvailabilitySwitch'
import ContentCard from '../../ContentCard'
import { useCategories } from '../../../context/categories/useCategories'
import type { IngredientManagement } from '../../../types/ingredient'
import styles from './IngredientManagementItem.module.css'

export type IngredientManagementItemProps = {
  ingredient: IngredientManagement
  disabled?: boolean
  onEdit: () => void
  onDelete: () => void
  onAvailabilityChange: (available: boolean) => void
}

/*
 * Future implementation: render a My Ingredients item with a category color
 * dot, ingredient name, category label, availability toggle, edit action, and
 * delete action.
 */
function IngredientManagementItem({ ingredient, disabled, onEdit, onDelete, onAvailabilityChange }: IngredientManagementItemProps) {
  const { getCategoryBySlug } = useCategories()
  const key = getCategoryBySlug(ingredient.category.slug)?.color_key
  const color = key && /^--cat-[a-z0-9-]+$/.test(key)
    ? `var(${key}, var(--color-category-fallback))`
    : 'var(--color-category-fallback)'

  return (
    <ContentCard className={styles.item} style={{ '--category-color': color } as CSSProperties}>
      <span className={styles.dot} aria-hidden="true" />
      <div className={styles.name}>
        <strong>{ingredient.name}</strong>
        <small>{ingredient.category.name}</small>
      </div>
      <AvailabilitySwitch ariaLabel={`Availability of ${ingredient.name}`} checked={ingredient.is_available}
        disabled={disabled || !ingredient.can_toggle_availability} onChange={onAvailabilityChange} />
      <button type="button" className={styles.action} aria-label={`Edit ${ingredient.name}`}
        disabled={disabled || (!ingredient.can_edit && !ingredient.can_toggle_availability)} onClick={onEdit}>
        <i className="bi bi-pencil" aria-hidden="true" />
      </button>
      <button type="button" className={`${styles.action} ${styles.delete}`} aria-label={`Delete ${ingredient.name}`}
        disabled={disabled || !ingredient.can_delete} onClick={onDelete}>
        <i className="bi bi-trash" aria-hidden="true" />
      </button>
    </ContentCard>
  )
}

export default IngredientManagementItem

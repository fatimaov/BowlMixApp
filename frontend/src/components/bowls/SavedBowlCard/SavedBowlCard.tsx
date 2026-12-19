import type { HTMLAttributes } from 'react'

import ContentCard from '../../ContentCard'
import IngredientChip from '../../ingredients/IngredientChip'
import type { SavedBowl } from '../../../types/savedBowl'
import styles from './SavedBowlCard.module.css'

export type SavedBowlCardProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  bowl: SavedBowl
  onEdit: () => void
  onRemove: () => void
  disabled?: boolean
}

/*
 * Future implementation: render a compact saved bowl item for the Saved Bowls
 * page. This differs from BowlCard, which is used for generated result/detail
 * cards. It should eventually show the saved bowl title, edit-name icon/action,
 * saved/favorite heart icon, and compact readonly ingredient chips. It may
 * reuse IngredientChip with a readonly variant for ingredient display. The
 * component should stay compact and should not include the full result-card
 * layout. BowlFingerprint is not required for MVP unless the design later
 * needs it.
 */
function SavedBowlCard({ bowl, onEdit, onRemove, disabled = false, className, ...props }: SavedBowlCardProps) {
  const ingredients = [...bowl.ingredients].sort((a, b) => a.category.sort_order - b.category.sort_order)
  return (
    <ContentCard {...props} className={[styles.card, className].filter(Boolean).join(' ')}>
      <div className={styles.header}>
        <div className={styles.title}>
          <h2>{bowl.name}</h2>
          <button type="button" className={styles.edit} onClick={onEdit} disabled={disabled} aria-label={`Edit ${bowl.name}`}>
            <i className="bi bi-pencil" aria-hidden="true" />
          </button>
        </div>
        <button type="button" className={styles.heart} onClick={onRemove} disabled={disabled} aria-label={`Remove ${bowl.name} from saved bowls`}>
          <i className="bi bi-heart-fill" aria-hidden="true" />
        </button>
      </div>
      <div className={styles.chips}>
        {ingredients.map(ingredient => <IngredientChip key={ingredient.id} ingredient={ingredient} />)}
      </div>
    </ContentCard>
  )
}

export default SavedBowlCard

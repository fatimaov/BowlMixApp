import AvailabilitySwitch from '../../AvailabilitySwitch'
import Button from '../../Button'
import type { IngredientSelectorOption } from '../../../types/ingredient'
import styles from './IngredientRow.module.css'

export type IngredientRowProps = {
  ingredient: IngredientSelectorOption
  selected: boolean
  disabled?: boolean
  onAdd: () => void
  onAvailabilityChange: (available: boolean) => void
}

function IngredientRow({ ingredient, selected, disabled, onAdd, onAvailabilityChange }: IngredientRowProps) {
  return (
    <div className={`list-group-item ${styles.row} ${selected ? styles.selected : !ingredient.is_available ? styles.unavailable : ''}`}>
      <AvailabilitySwitch checked={ingredient.is_available}
        ariaLabel={`Availability of ${ingredient.name}`}
        disabled={disabled || !ingredient.can_toggle_availability}
        onChange={onAvailabilityChange} />
      <span className={styles.name}>{ingredient.name}</span>
      {ingredient.is_available ? (
        <Button size="S" variant="secondary" weight="regular" fixedWidth
          disabled={disabled || selected || !ingredient.selectable} onClick={onAdd}>
          {selected ? 'Selected' : 'Add'}
        </Button>
      ) : <small>Unavailable</small>}
    </div>
  )
}

export default IngredientRow

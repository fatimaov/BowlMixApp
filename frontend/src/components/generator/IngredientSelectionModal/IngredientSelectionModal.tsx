import { useState } from 'react'

import ErrorMessage from '../../ErrorMessage'
import Modal from '../../Modal'
import SearchInput from '../../SearchInput'
import IngredientChip from '../../ingredients/IngredientChip'
import IngredientRow from '../../ingredients/IngredientRow'
import { useUserIngredients } from '../../../context/userIngredients/useUserIngredients'
import type { Category } from '../../../types/category'
import type { IngredientSelectorOption } from '../../../types/ingredient'
import styles from './IngredientSelectionModal.module.css'

export type IngredientSelectionModalProps = {
  category: Category
  mode?: 'select' | 'lock' | 'exclude'
  disabledIds?: number[]
  selected: IngredientSelectorOption[]
  max: number
  rule: string
  onConfirm: (ingredients: IngredientSelectorOption[]) => void
  onClose: () => void
  onUnavailable: (id: number) => void
}

function IngredientSelectionModal({ category, selected, max, rule, onConfirm, onClose, onUnavailable, mode = 'select', disabledIds = [] }: IngredientSelectionModalProps) {
  const { ingredients, isLoading, isMutating, error, loadIngredients, updateAvailability, clearError } = useUserIngredients()
  const [draft, setDraft] = useState(selected)
  const [query, setQuery] = useState('')
  const [availabilityFailed, setAvailabilityFailed] = useState(false)

  const options: IngredientSelectorOption[] = ingredients
    .filter(item => item.category.id === category.id && item.is_active)
    .map(item => ({ ...item, selectable: item.is_available && item.is_active && !disabledIds.includes(item.id) }))
    .sort((a, b) => a.name.localeCompare(b.name))

  function add(ingredient: IngredientSelectorOption) {
    if (!ingredient.selectable || draft.length >= max) return
    setDraft(current => current.some(item => item.id === ingredient.id) ? current : [...current, ingredient])
  }

  async function changeAvailability(ingredient: IngredientSelectorOption, available: boolean) {
    clearError()
    setAvailabilityFailed(false)
    if (!await updateAvailability(ingredient.id, { is_available: available })) {
      setAvailabilityFailed(true)
      return
    }
    if (!available) {
      setDraft(current => current.filter(item => item.id !== ingredient.id))
      onUnavailable(ingredient.id)
    }
  }

  const color = /^--cat-[a-z0-9-]+$/.test(category.color_key)
    ? `var(${category.color_key}, var(--color-category-fallback))` : 'var(--color-category-fallback)'
  const filtered = options.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <Modal isOpen title={<span className={styles.title}>
      <span className={styles.dot} style={{ backgroundColor: color }} aria-hidden="true" />
      {category.name} – {mode === 'lock' ? 'Lock ingredients' : mode === 'exclude' ? 'Exclude ingredients' : 'Add Ingredients'}
      {mode !== 'select' && <i className={mode === 'lock' ? 'bi bi-lock' : 'bi bi-dash-circle'} aria-hidden="true" />}
    </span>} onClose={onClose}
      onConfirm={() => onConfirm(draft)} isSubmitting={isMutating} confirmDisabled={isLoading || (!!error && !ingredients.length)}>
      <div className={styles.content}>
        <p className={styles.rule}>{rule}</p>
        <SearchInput value={query} onChange={event => setQuery(event.target.value)} />
        {!!draft.length && <div className={styles.chips}>
          {draft.map(item => <IngredientChip key={item.id} ingredient={item} variant="selected"
            disabled={isMutating} onRemove={() => setDraft(current => current.filter(value => value.id !== item.id))} />)}
        </div>}
        <ErrorMessage message={availabilityFailed || !ingredients.length ? error ?? undefined : undefined} />
        {error && !ingredients.length && <button type="button" className="btn btn-link" onClick={() => { void loadIngredients() }}>Retry</button>}
        <div className={styles.list}>
          {isLoading && <p role="status">Loading ingredients…</p>}
          {!isLoading && !error && !filtered.length && <p>No matching ingredients.</p>}
          {[true, false].map(available => {
            const rows = filtered.filter(item => item.is_available === available)
            if (!rows.length) return null
            return <section key={String(available)}>
              <h3>{available ? 'Available' : 'Unavailable'}</h3>
              <div className="list-group">
                {rows.map(item => <IngredientRow key={item.id} ingredient={item}
                  selected={draft.some(value => value.id === item.id)} disabled={isMutating}
                  onAdd={() => add(item)} onAvailabilityChange={value => { void changeAvailability(item, value) }} />)}
              </div>
            </section>
          })}
        </div>
      </div>
    </Modal>
  )
}

export default IngredientSelectionModal

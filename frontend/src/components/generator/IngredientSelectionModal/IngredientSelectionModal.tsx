import { useEffect, useState } from 'react'

import ErrorMessage from '../../ErrorMessage'
import Modal from '../../Modal'
import SearchInput from '../../SearchInput'
import IngredientChip from '../../ingredients/IngredientChip'
import IngredientRow from '../../ingredients/IngredientRow'
import { useAuth } from '../../../context/auth/useAuth'
import { useUserIngredients } from '../../../context/userIngredients/useUserIngredients'
import { getSelectorOptions } from '../../../services/userIngredientsService'
import type { Category } from '../../../types/category'
import type { IngredientSelectorOption } from '../../../types/ingredient'
import styles from './IngredientSelectionModal.module.css'

export type IngredientSelectionModalProps = {
  category: Category
  selected: IngredientSelectorOption[]
  max: number
  rule: string
  onConfirm: (ingredients: IngredientSelectorOption[]) => void
  onClose: () => void
  onUnavailable: (id: number) => void
}

function IngredientSelectionModal({ category, selected, max, rule, onConfirm, onClose, onUnavailable }: IngredientSelectionModalProps) {
  const { token } = useAuth()
  const { updateAvailability, isMutating, error: mutationError, clearError } = useUserIngredients()
  const [draft, setDraft] = useState(selected)
  const [options, setOptions] = useState<IngredientSelectorOption[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        if (!token) throw new Error('Authentication is required.')
        const ingredients = await getSelectorOptions(token, category.id)
        if (active) setOptions(ingredients)
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Unable to load ingredients.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [token, category.id, retry])

  function add(ingredient: IngredientSelectorOption) {
    if (!ingredient.selectable || draft.length >= max) return
    setDraft(current => current.some(item => item.id === ingredient.id) ? current : [...current, ingredient])
  }

  async function changeAvailability(ingredient: IngredientSelectorOption, available: boolean) {
    clearError()
    if (!await updateAvailability(ingredient.id, { is_available: available })) return
    setOptions(current => current.map(item => item.id === ingredient.id
      ? { ...item, is_available: available, selectable: available && item.is_active } : item))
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
      {category.name} – Add Ingredients
    </span>} onClose={onClose}
      onConfirm={() => onConfirm(draft)} isSubmitting={isMutating} confirmDisabled={loading}>
      <div className={styles.content}>
        <p className={styles.rule}>{rule}</p>
        <SearchInput value={query} onChange={event => setQuery(event.target.value)} />
        {!!draft.length && <div className={styles.chips}>
          {draft.map(item => <IngredientChip key={item.id} ingredient={item} variant="selected"
            disabled={isMutating} onRemove={() => setDraft(current => current.filter(value => value.id !== item.id))} />)}
        </div>}
        <ErrorMessage message={error || (mutationError ?? undefined)} />
        {error && <button type="button" className="btn btn-link" onClick={() => setRetry(value => value + 1)}>Retry</button>}
        <div className={styles.list}>
          {loading && <p role="status">Loading ingredients…</p>}
          {!loading && !error && !filtered.length && <p>No matching ingredients.</p>}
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

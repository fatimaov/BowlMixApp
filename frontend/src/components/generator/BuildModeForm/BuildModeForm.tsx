import { useEffect, useRef, useState, type CSSProperties } from 'react'

import Button from '../../Button'
import ErrorMessage from '../../ErrorMessage'
import IngredientChip from '../../ingredients/IngredientChip'
import IngredientSelectionModal from '../IngredientSelectionModal'
import { useAuth } from '../../../context/auth/useAuth'
import { useCategories } from '../../../context/categories/useCategories'
import { useUserIngredients } from '../../../context/userIngredients/useUserIngredients'
import { getPairingSuggestions } from '../../../services/pairingSuggestionsService'
import type { Category } from '../../../types/category'
import type { IngredientSelectorOption } from '../../../types/ingredient'
import { buildModeRules, ruleLabel } from './buildModeRules'
import styles from './BuildModeForm.module.css'

export type BuildModeFormProps = {
  onBuild: (ids: number[]) => Promise<void>
  onSelectionChange: () => void
  isBuilding: boolean
  buildMessage: string
  buildError: string
}

function BuildModeForm({ onBuild, onSelectionChange, isBuilding, buildMessage, buildError }: BuildModeFormProps) {
  const { token } = useAuth()
  const { categories, isLoading, error: categoryError, loadCategories } = useCategories()
  const { ingredients } = useUserIngredients()
  const [selected, setSelected] = useState<IngredientSelectorOption[]>([])
  const [openCategory, setOpenCategory] = useState<Category | null>(null)
  const [suggestions, setSuggestions] = useState<Record<number, number[]>>({})
  const [requests, setRequests] = useState<Record<number, number>>({})
  const [suggesting, setSuggesting] = useState<number | null>(null)
  const [suggestionError, setSuggestionError] = useState('')
  const [validation, setValidation] = useState('')
  const [validationAttempt, setValidationAttempt] = useState(0)
  const errorRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const ordered = [...categories].filter(category => buildModeRules[category.slug])
    .sort((a, b) => a.sort_order - b.sort_order)

  useEffect(() => {
    if (isBuilding || (!validation && !buildError)) return
    const element = errorRef.current
    if (!element) return
    element.focus({ preventScroll: true })
    const scroll = scrollRef.current
    if (scroll) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      scroll.scrollTo({ top: scroll.scrollHeight, behavior: reducedMotion ? 'instant' : 'smooth' })
    }
  }, [validation, validationAttempt, buildError, isBuilding])

  function updateSelected(next: IngredientSelectorOption[]) {
    setSelected(next)
    setValidation('')
    onSelectionChange()
  }

  function confirmCategory(items: IngredientSelectorOption[]) {
    if (!openCategory) return
    updateSelected([...selected.filter(item => item.category.id !== openCategory.id), ...items])
    setOpenCategory(null)
  }

  function remove(id: number) {
    updateSelected(selected.filter(item => item.id !== id))
  }

  function addSuggestion(id: number) {
    const item = ingredients.find(ingredient => ingredient.id === id && ingredient.is_available && ingredient.is_active)
    if (!item || selected.some(value => value.id === id)) return
    const rule = buildModeRules[item.category.slug]
    if (!rule || selected.filter(value => value.category.id === item.category.id).length >= rule.max) return
    updateSelected([...selected, { ...item, selectable: true }])
  }

  async function suggest(category: Category) {
    if (!token || suggesting !== null || (requests[category.id] ?? 0) >= 3) return
    setSuggesting(category.id)
    setSuggestionError('')
    setRequests(current => ({ ...current, [category.id]: (current[category.id] ?? 0) + 1 }))
    try {
      const result = await getPairingSuggestions(token, {
        target_category_id: category.id,
        selected_ingredient_ids: selected.map(item => item.id),
      })
      setSuggestions(current => ({
        ...current, [category.id]: result.pairing_suggestions.suggestions.map(item => item.id),
      }))
    } catch (reason) {
      setSuggestionError(reason instanceof Error ? reason.message : 'Unable to load suggestions.')
    } finally {
      setSuggesting(null)
    }
  }

  function submit() {
    const missing = ordered.filter(category =>
      selected.filter(item => item.category.id === category.id).length < buildModeRules[category.slug].min)
    if (!ordered.length || missing.length) {
      setValidationAttempt(value => value + 1)
      setValidation(missing.length ? 'Select the required ingredients for ' + missing.map(category => category.name).join(', ') + '.' : 'Categories are unavailable.')
      return
    }
    setValidation('')
    void onBuild(selected.map(item => item.id))
  }

  return (
    <div className={styles.form}>
      <div className={styles.scroll} ref={scrollRef}>
        {isLoading && <p role="status">Loading categories…</p>}
        <ErrorMessage message={categoryError ?? undefined} />
        {categoryError && <Button variant="secondary" onClick={() => { void loadCategories() }}>Retry</Button>}
        {ordered.map(category => {
          const rule = buildModeRules[category.slug]
          const items = selected.filter(item => item.category.id === category.id)
          const full = items.length >= rule.max
          const color = /^--cat-[a-z0-9-]+$/.test(category.color_key)
            ? `var(${category.color_key}, var(--color-category-fallback))` : 'var(--color-category-fallback)'
          const suggested = (suggestions[category.id] ?? [])
            .map(id => ingredients.find(item => item.id === id))
            .filter(item => item && item.is_available && !selected.some(value => value.id === item.id))
          return (
            <section key={category.id} className={styles.category} style={{ '--category-color': color } as CSSProperties}>
              <div className={styles.heading}>
                <h2><span className={styles.dot} />{category.name}</h2>
                <span className={rule.min ? styles.required : styles.optional}>{ruleLabel(rule.min, rule.max)}</span>
              </div>
              <div className={styles.actions}>
                <Button variant="secondary" size="S" weight="regular" fullWidth disabled={full || isBuilding}
                  onClick={() => setOpenCategory(category)}>{items.length ? 'Add ingredients' : 'Add'}</Button>
                <Button variant="ai" size="S" disabled={full || suggesting !== null || (requests[category.id] ?? 0) >= 3 || isBuilding}
                  icon={suggesting === category.id ? <span className="spinner-border spinner-border-sm" /> : undefined}
                  aria-busy={suggesting === category.id} onClick={() => { void suggest(category) }}
                  aria-label={suggesting === category.id ? 'Loading ' + category.name + ' pairings' : 'Suggest ' + category.name + ' pairings'}>AI suggestions</Button>
              </div>
              {!!items.length && <div className={styles.chips}>
                {items.map(item => <IngredientChip key={item.id} ingredient={item} variant="selected"
                  disabled={isBuilding} onRemove={() => remove(item.id)} />)}
              </div>}
              {!full && !!suggested.length && <div className={styles.suggestions}>
                <small>Pairing suggestions</small>
                <div className={styles.chips}>
                  {suggested.map(item => item && <IngredientChip key={item.id} ingredient={item}
                    variant="addable" onAdd={() => addSuggestion(item.id)} />)}
                </div>
              </div>}
              {!!requests[category.id] && <small className={styles.attempts}>{requests[category.id]} of 3 suggestions requested</small>}
            </section>
          )
        })}
        <ErrorMessage message={suggestionError} />
        {buildMessage && <p role="status">{buildMessage}</p>}
        {(validation || buildError) && <div ref={errorRef} tabIndex={-1} className={styles.buildError}>
          <ErrorMessage message={validation || buildError} />
        </div>}
      </div>
      <div className={styles.footer}>
        <Button size="L" fullWidth disabled={isBuilding || isLoading || !!categoryError} onClick={submit}>
          {isBuilding ? 'Building bowl…' : 'Build Bowl'}
        </Button>
      </div>
      {openCategory && <IngredientSelectionModal key={openCategory.id} category={openCategory}
        selected={selected.filter(item => item.category.id === openCategory.id)}
        max={buildModeRules[openCategory.slug].max}
        rule={ruleLabel(buildModeRules[openCategory.slug].min, buildModeRules[openCategory.slug].max)}
        onConfirm={confirmCategory} onClose={() => setOpenCategory(null)} onUnavailable={remove} />}
    </div>
  )
}

export default BuildModeForm

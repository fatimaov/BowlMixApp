import { useEffect, useRef, useState, type CSSProperties } from 'react'

import Button from '../../Button'
import InfoBox from '../../InfoBox'
import ErrorMessage from '../../ErrorMessage'
import IngredientChip from '../../ingredients/IngredientChip'
import IngredientSelectionModal from '../IngredientSelectionModal'
import { useCategories } from '../../../context/categories/useCategories'
import type { Category } from '../../../types/category'
import type { IngredientSelectorOption } from '../../../types/ingredient'
import { buildModeRules } from '../BuildModeForm/buildModeRules'
import styles from './GenerateModeForm.module.css'

export type GenerateConstraints = {
  locked: IngredientSelectorOption[]
  excluded: IngredientSelectorOption[]
}

export type GenerateModeFormProps = {
  constraints: GenerateConstraints
  onChange: (constraints: GenerateConstraints) => void
  onGenerate: () => void
  error: string
}

type Picker = { category: Category; mode: 'lock' | 'exclude' }
const MAX_LOCKED_CATEGORIES = 3

function GenerateModeForm({ constraints, onChange, onGenerate, error }: GenerateModeFormProps) {
  const { categories, isLoading, error: categoryError, loadCategories } = useCategories()
  const [picker, setPicker] = useState<Picker | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!error) return
    const scroll = scrollRef.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scroll?.scrollTo({ top: scroll.scrollHeight, behavior: reducedMotion ? 'instant' : 'smooth' })
  }, [error])
  const ordered = [...categories].filter(category => buildModeRules[category.slug])
    .sort((a, b) => a.sort_order - b.sort_order)
  const lockedCategories = new Set(constraints.locked.map(item => item.category.id))

  function remove(mode: 'locked' | 'excluded', id: number) {
    onChange({ ...constraints, [mode]: constraints[mode].filter(item => item.id !== id) })
  }

  function confirm(items: IngredientSelectorOption[]) {
    if (!picker) return
    const key = picker.mode === 'lock' ? 'locked' : 'excluded'
    onChange({ ...constraints, [key]: [
      ...constraints[key].filter(item => item.category.id !== picker.category.id), ...items,
    ] })
    setPicker(null)
  }

  function unavailable(id: number) {
    onChange({
      locked: constraints.locked.filter(item => item.id !== id),
      excluded: constraints.excluded.filter(item => item.id !== id),
    })
  }

  return (
    <div className={styles.form}>
      <div className={styles.info}>
        <InfoBox><i className="bi bi-lock" aria-hidden="true" /> Lock to include
        <span className={styles.divider} />
        <i className="bi bi-dash-circle" aria-hidden="true" /> Exclude to avoid</InfoBox>
      </div>
      <div className={styles.scroll} ref={scrollRef}>
        {isLoading && <p role="status">Loading categories…</p>}
        <ErrorMessage message={categoryError ?? undefined} />
        {categoryError && <Button variant="secondary" onClick={() => { void loadCategories() }}>Retry</Button>}
        {ordered.map(category => {
          const color = /^--cat-[a-z0-9-]+$/.test(category.color_key)
            ? `var(${category.color_key}, var(--color-category-fallback))` : 'var(--color-category-fallback)'
          const canLock = lockedCategories.has(category.id) || lockedCategories.size < MAX_LOCKED_CATEGORIES
          return <section key={category.id} className={styles.category} style={{ '--category-color': color } as CSSProperties}>
            <h2><span className={styles.dot} />{category.name}</h2>
            {(['lock', 'exclude'] as const).map(mode => {
              const key = mode === 'lock' ? 'locked' : 'excluded'
              const items = constraints[key].filter(item => item.category.id === category.id)
              return <div key={mode} className={styles.constraint}>
                <div className={styles.heading}>
                  <span><i className={mode === 'lock' ? 'bi bi-lock' : 'bi bi-dash-circle'} aria-hidden="true" />
                    {mode === 'lock' ? 'Locked ingredients' : 'Exclude ingredients'}
                    {mode === 'lock' && <small>{buildModeRules[category.slug].max} max</small>}
                  </span>
                  <Button variant="secondary" size="S" weight="regular" fixedWidth
                    disabled={mode === 'lock' && !canLock}
                    title={mode === 'lock' && !canLock ? 'Lock ingredients in at most 3 categories.' : undefined}
                    onClick={() => setPicker({ category, mode })}>Add</Button>
                </div>
                {items.length ? <div className={styles.chips}>
                  {items.map(item => <IngredientChip key={item.id} ingredient={item} variant="selected"
                    onRemove={() => remove(key, item.id)} />)}
                </div> : <p className={styles.empty}>None selected</p>}
              </div>
            })}
          </section>
        })}
        {lockedCategories.size >= MAX_LOCKED_CATEGORIES && <p className={styles.limit}>Three categories are locked. Remove a lock to use another category.</p>}
        <ErrorMessage message={error} />
      </div>
      <div className={styles.footer}>
        <Button size="L" fullWidth disabled={isLoading || !!categoryError || !ordered.length} onClick={onGenerate}>Generate 3 Bowls</Button>
      </div>
      {picker && <IngredientSelectionModal key={picker.category.id + picker.mode}
        category={picker.category} mode={picker.mode}
        selected={constraints[picker.mode === 'lock' ? 'locked' : 'excluded'].filter(item => item.category.id === picker.category.id)}
        disabledIds={constraints[picker.mode === 'lock' ? 'excluded' : 'locked'].map(item => item.id)}
        max={picker.mode === 'lock' ? buildModeRules[picker.category.slug].max : Number.MAX_SAFE_INTEGER}
        rule={picker.mode === 'lock' ? `${buildModeRules[picker.category.slug].max} max` : 'Select ingredients to exclude'}
        onConfirm={confirm} onClose={() => setPicker(null)} onUnavailable={unavailable} />}
    </div>
  )
}

export default GenerateModeForm

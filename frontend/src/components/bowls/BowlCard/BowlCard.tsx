import type { CSSProperties, HTMLAttributes } from 'react'

import { useCategories } from '../../../context/categories/useCategories'
import type { Bowl, BowlIngredient, BowlIngredientsByCategory } from '../../../types/bowl'
import Button from '../../Button'
import IngredientChip from '../../ingredients/IngredientChip'
import BowlFingerprint from '../BowlFingerprint'
import styles from './BowlCard.module.css'

export type BowlCardProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  bowl: Bowl
  canEditName?: boolean
  name?: string
  onNameChange?: (name: string) => void
  canSave?: boolean
  onSave?: () => void
  isSaving?: boolean
  isSaved?: boolean
  saveError?: string
}

function BowlCard({
  bowl, className, canEditName = false, name = bowl.name, onNameChange,
  canSave = false, onSave, isSaving = false, isSaved = false, saveError, ...props
}: BowlCardProps) {
  const { getCategoryBySlug } = useCategories()
  const groups = (Object.entries(bowl.ingredients) as [keyof BowlIngredientsByCategory, BowlIngredient[]][])
    .filter(([, ingredients]) => ingredients.length > 0)
    .map(([key, ingredients], index) => {
      const category = ingredients[0].category
      const metadata = getCategoryBySlug(category.slug)
      const color = category.color_key || metadata?.color_key || ''
      return {
        key,
        name: category.name,
        ingredients,
        order: metadata?.sort_order ?? index + 1,
        color: /^--cat-[a-z0-9-]+$/.test(color) ? color : '',
      }
    })
    .sort((a, b) => a.order - b.order)

  return (
    <article {...props} className={[styles.card, className].filter(Boolean).join(' ')}>
      {canEditName ? (
        <input
          className={styles.nameInput}
          aria-label="Bowl name"
          value={name}
          disabled={isSaved || isSaving || !onNameChange}
          onChange={event => onNameChange?.(event.currentTarget.value)}
        />
      ) : <h2 className={styles.name}>{name}</h2>}

      <div className={styles.fingerprint}>
        <BowlFingerprint ingredients={groups.flatMap(group => group.ingredients)} />
      </div>

      <div className={styles.ingredients} tabIndex={0} role="region" aria-label="Bowl ingredients">
        {groups.map(group => {
          const colorStyle = {
            '--category-color': group.color
              ? `var(${group.color}, var(--color-category-fallback))`
              : 'var(--color-category-fallback)',
          } as CSSProperties
          return (
            <div key={group.key} className={styles.group} style={colorStyle}>
              <span className={styles.category}><span className={styles.dot} aria-hidden="true" />{group.name}</span>
              <div className={styles.chips}>
                {group.ingredients.map(ingredient => <IngredientChip key={ingredient.id} ingredient={ingredient} />)}
              </div>
            </div>
          )
        })}
      </div>

      {canSave && (
        <div className={styles.actions}>
          <Button size="S" fixedWidth onClick={onSave} disabled={!onSave || isSaving || isSaved}>
            {isSaved ? 'Saved' : isSaving ? 'Saving…' : 'Save bowl'}
          </Button>
          {saveError && <p className={styles.error} role="alert">{saveError}</p>}
        </div>
      )}
    </article>
  )
}

export default BowlCard

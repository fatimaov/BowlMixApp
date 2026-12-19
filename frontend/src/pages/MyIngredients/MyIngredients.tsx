import { useState, type CSSProperties } from 'react'

import Button from '../../components/Button'
import AvailabilitySwitch from '../../components/AvailabilitySwitch'
import ErrorMessage from '../../components/ErrorMessage'
import AppHeader from '../../components/layout/AppHeader'
import Modal from '../../components/Modal'
import PageTitle from '../../components/PageTitle'
import SearchInput from '../../components/SearchInput'
import IngredientManagementItem from '../../components/ingredients/IngredientManagementItem'
import { useCategories } from '../../context/categories/useCategories'
import { useUserIngredients } from '../../context/userIngredients/useUserIngredients'
import type { IngredientManagement } from '../../types/ingredient'
import styles from './MyIngredients.module.css'

type Dialog = { kind: 'add' } | { kind: 'edit' | 'delete'; id: number }

function MyIngredientsPage() {
  const {
    ingredients, isLoading, isMutating, error, clearError, loadIngredients,
    createIngredient, renameIngredient, updateAvailability, deleteIngredient,
  } = useUserIngredients()
  const { categories, isLoading: categoriesLoading, error: categoriesError, loadCategories } = useCategories()
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [available, setAvailable] = useState(true)
  const [validation, setValidation] = useState('')

  const selected = dialog && dialog.kind !== 'add'
    ? ingredients.find(ingredient => ingredient.id === dialog.id)
    : undefined
  const editing = dialog?.kind === 'edit'
  const adding = dialog?.kind === 'add'
  const deleting = dialog?.kind === 'delete'
  const isDefault = editing && selected?.is_default
  const filtered = ingredients.filter(ingredient =>
    ingredient.name.toLowerCase().includes(query.trim().toLowerCase()))
  const orderedCategories = [...categories].sort((a, b) => a.sort_order - b.sort_order)
  const selectedCategory = categories.find(category => String(category.id) === categoryId)
  const colorKey = selectedCategory?.color_key
  const categoryColor = colorKey && /^--cat-[a-z0-9-]+$/.test(colorKey)
    ? `var(${colorKey}, var(--color-category-fallback))`
    : 'var(--color-category-fallback)'

  function openDialog(next: Dialog, ingredient?: IngredientManagement) {
    clearError()
    setValidation('')
    setName(ingredient?.name ?? '')
    setCategoryId(ingredient ? String(ingredient.category.id) : '')
    setAvailable(ingredient?.is_available ?? true)
    setDialog(next)
  }

  function closeDialog() {
    if (isMutating) return
    setDialog(null)
    setValidation('')
    clearError()
  }

  async function confirm() {
    if (isMutating || !dialog) return
    setValidation('')
    if (deleting && selected?.can_delete) {
      if (await deleteIngredient(selected.id) !== null) closeAfterSuccess()
      return
    }
    if (!name.trim() || !categoryId) {
      setValidation('Enter an ingredient name and select a category.')
      return
    }
    if (adding) {
      if (await createIngredient({ name: name.trim(), category_id: Number(categoryId), is_available: available })) closeAfterSuccess()
      return
    }
    if (!editing || !selected) return
    if (selected.can_edit && name.trim() !== selected.name) {
      if (!await renameIngredient(selected.id, { name: name.trim() })) return
    }
    if (selected.can_toggle_availability && available !== selected.is_available) {
      if (!await updateAvailability(selected.id, { is_available: available })) return
    }
    closeAfterSuccess()
  }

  function closeAfterSuccess() {
    setDialog(null)
    setValidation('')
    clearError()
  }

  async function toggle(ingredient: IngredientManagement, value: boolean) {
    if (isMutating || !ingredient.can_toggle_availability) return
    clearError()
    await updateAvailability(ingredient.id, { is_available: value })
  }

  return (
    <div className={styles.page}>
      <AppHeader variant="private" />
      <main className={styles.content}>
        <PageTitle title="My Ingredients" />
        <SearchInput className={styles.search} value={query} onChange={event => setQuery(event.target.value)} />
        {!dialog && <ErrorMessage message={error ?? undefined} />}
        {isLoading ? <p className={styles.message} role="status">Loading ingredients…</p> :
          error && !ingredients.length && !dialog ? <Button variant="secondary" onClick={() => { void loadIngredients() }}>Retry</Button> :
          <div className={styles.list}>
            {filtered.map(ingredient => (
              <IngredientManagementItem key={ingredient.id} ingredient={ingredient} disabled={isMutating}
                onEdit={() => openDialog({ kind: 'edit', id: ingredient.id }, ingredient)}
                onDelete={() => openDialog({ kind: 'delete', id: ingredient.id }, ingredient)}
                onAvailabilityChange={value => { void toggle(ingredient, value) }} />
            ))}
            {!filtered.length && <p className={styles.message}>{query.trim() ? 'No matching ingredients.' : 'No ingredients yet.'}</p>}
          </div>}
        <div className={styles.footer}>
          <Button fullWidth size="L" onClick={() => openDialog({ kind: 'add' })} disabled={isMutating}>Add Ingredient</Button>
        </div>
      </main>

      <Modal isOpen={adding || editing} title={adding ? 'Add Ingredient' : 'Edit Ingredient'}
        onClose={closeDialog} onConfirm={() => { void confirm() }} isSubmitting={isMutating}
        confirmDisabled={!!isDefault && available === selected?.is_available}>
        <div className={styles.fields}>
          {isDefault && <div className={styles.notice}>
            <strong><i className="bi bi-info-circle" aria-hidden="true" /> Default Ingredient</strong>
            <span>This is a global BowlMix ingredient.<br />You can only change its availability for your account.</span>
          </div>}
          <div className={styles.field}>
            <label htmlFor="ingredient-name">Ingredient name:</label>
            <input id="ingredient-name" className="form-control" value={name} onChange={event => setName(event.target.value)}
              disabled={!!isDefault} required />
          </div>
          <div className={styles.field}>
            <label htmlFor="ingredient-category">Category:</label>
            <div className={styles.categoryField} style={{ '--category-color': categoryColor } as CSSProperties}>
              <span className={styles.categoryDot} aria-hidden="true" />
              <select id="ingredient-category" className="form-select" value={categoryId}
                onChange={event => setCategoryId(event.target.value)} disabled={editing || categoriesLoading} required>
                <option value="">Select a category</option>
                {orderedCategories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
            {adding && categoriesError && <><ErrorMessage message={categoriesError} />
              <Button variant="secondary" onClick={() => { void loadCategories() }}>Retry categories</Button></>}
          </div>
          <div className={styles.field}>
            <span>Availability:</span>
            <AvailabilitySwitch ariaLabel="Ingredient availability" checked={available}
              onChange={setAvailable} label={available ? 'Available' : 'Unavailable'}
              disabled={editing && !selected?.can_toggle_availability} />
          </div>
          <ErrorMessage message={validation || (error ?? undefined)} />
        </div>
      </Modal>

      <Modal isOpen={deleting} title="Delete Ingredient" onClose={closeDialog}
        onConfirm={() => { void confirm() }} isSubmitting={isMutating} submittingLabel="Deleting…">
        <div className={styles.deletePrompt}>
          <div className={styles.deleteIcon}><i className="bi bi-trash" aria-hidden="true" /></div>
          <strong>Are you sure you want to delete “{selected?.name}”?</strong>
          <p>This ingredient will be removed from your collection.</p>
          <p>It won’t be used in new generations.</p>
          <ErrorMessage message={error ?? undefined} />
        </div>
      </Modal>
    </div>
  )
}

export default MyIngredientsPage

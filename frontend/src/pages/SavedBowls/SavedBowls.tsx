import { useEffect, useState, type CSSProperties } from 'react'

import SavedBowlCard from '../../components/bowls/SavedBowlCard'
import Button from '../../components/Button'
import ErrorMessage from '../../components/ErrorMessage'
import AppHeader from '../../components/layout/AppHeader'
import Modal from '../../components/Modal'
import PageTitle from '../../components/PageTitle'
import SearchInput from '../../components/SearchInput'
import { useAuth } from '../../context/auth/useAuth'
import { useCategories } from '../../context/categories/useCategories'
import { deleteSavedBowl, getSavedBowls, renameSavedBowl } from '../../services/savedBowlsService'
import type { SavedBowl } from '../../types/savedBowl'
import styles from './SavedBowls.module.css'

function SavedBowlsPage() {
  const { token } = useAuth()
  const { categories } = useCategories()
  const [bowls, setBowls] = useState<SavedBowl[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<SavedBowl | null>(null)
  const [name, setName] = useState('')
  const [editError, setEditError] = useState('')
  const [pendingId, setPendingId] = useState<number | null>(null)
  const normalizedQuery = query.trim().toLowerCase()
  const filteredBowls = bowls.filter(bowl => bowl.name.toLowerCase().includes(normalizedQuery))

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        if (!token) throw new Error('Authentication is required.')
        const data = await getSavedBowls(token)
        if (active) setBowls(data.saved_bowls)
      } catch (error) {
        if (active) setError(error instanceof Error ? error.message : 'Unable to load saved bowls.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [token, reload])

  function openEdit(bowl: SavedBowl) {
    setEditing(bowl)
    setName(bowl.name)
    setEditError('')
  }

  async function confirmEdit() {
    if (!token || !editing || pendingId !== null || !name.trim()) return
    setPendingId(editing.id)
    setEditError('')
    try {
      const { saved_bowl } = await renameSavedBowl(token, editing.id, { custom_name: name.trim() })
      setBowls(current => current.map(bowl => bowl.id === saved_bowl.id ? saved_bowl : bowl))
      setEditing(null)
    } catch (error) {
      setEditError(error instanceof Error ? error.message : 'Unable to rename saved bowl.')
    } finally {
      setPendingId(null)
    }
  }

  async function removeBowl(id: number) {
    if (!token || pendingId !== null) return
    setPendingId(id)
    setError('')
    try {
      await deleteSavedBowl(token, id)
      setBowls(current => current.filter(bowl => bowl.id !== id))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to remove saved bowl.')
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div className={styles.page}>
      <AppHeader variant="private" />
      <main className={styles.content}>
        <PageTitle title="Saved Bowls" />
        <SearchInput className={styles.search} value={query} onChange={event => setQuery(event.target.value)}
          placeholder="Search saved bowls" aria-label="Search saved bowls" />
        <div className={styles.legend} aria-label="Ingredient categories">
          {[...categories].sort((a, b) => a.sort_order - b.sort_order).map(category => {
            const color = /^--cat-[a-z0-9-]+$/.test(category.color_key)
              ? `var(${category.color_key}, var(--color-category-fallback))`
              : 'var(--color-category-fallback)'
            return <span key={category.id} style={{ '--category-color': color } as CSSProperties}><i aria-hidden="true" />{category.name}</span>
          })}
        </div>
        {loading && <p className={styles.message} role="status">Loading saved bowls…</p>}
        <ErrorMessage message={error} />
        {error && !bowls.length && <Button variant="secondary" onClick={() => setReload(value => value + 1)}>Retry</Button>}
        {!loading && !error && !bowls.length && <p className={styles.message}>You haven’t saved any bowls yet.</p>}
        {!loading && bowls.length > 0 && !filteredBowls.length && <p className={styles.message} role="status">No matching saved bowls.</p>}
        <div className={styles.list}>
          {filteredBowls.map(bowl => (
            <SavedBowlCard key={bowl.id} bowl={bowl} disabled={pendingId !== null}
              onEdit={() => openEdit(bowl)} onRemove={() => { void removeBowl(bowl.id) }} />
          ))}
        </div>
      </main>
      <Modal isOpen={editing !== null} title="Edit Bowl name" onClose={() => setEditing(null)}
        onConfirm={() => { void confirmEdit() }} isSubmitting={pendingId !== null}
        confirmDisabled={!name.trim() || name.trim() === editing?.name}>
        <label className="visually-hidden" htmlFor="saved-bowl-name">Bowl name</label>
        <input id="saved-bowl-name" className={`form-control ${styles.nameInput}`} value={name}
          onChange={event => setName(event.target.value)} maxLength={120} required autoFocus />
        <div className={styles.editError}><ErrorMessage message={editError} /></div>
      </Modal>
    </div>
  )
}

export default SavedBowlsPage

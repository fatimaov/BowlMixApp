import { useState } from 'react'

import { useAuth } from '../../../context/auth/useAuth'
import { deleteSavedBowl, saveBowl } from '../../../services/savedBowlsService'
import type { Bowl } from '../../../types/bowl'
import ErrorMessage from '../../ErrorMessage'
import Modal from '../../Modal'
import BowlCard from '../BowlCard'
import styles from './GeneratedBowlResult.module.css'

export type GeneratedBowlResultProps = {
  bowl: Bowl
  className?: string
}

function GeneratedBowlResult({ bowl, className }: GeneratedBowlResultProps) {
  const { token } = useAuth()
  const [name, setName] = useState(bowl.name)
  const [draftName, setDraftName] = useState(bowl.name)
  const [editing, setEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [savedId, setSavedId] = useState<number | null>(null)
  const isSaved = savedId !== null
  const [error, setError] = useState('')

  function openNameEditor() {
    setDraftName(name)
    setEditing(true)
  }

  function confirmName() {
    if (!draftName.trim()) return
    setName(draftName.trim())
    setEditing(false)
  }

  async function save() {
    if (!token || isSaving) return
    setIsSaving(true)
    setError('')
    try {
      const ingredients = Object.fromEntries(
        Object.entries(bowl.ingredients).map(([category, items]) => [category, items.map(item => item.id)])
      )
      if (savedId !== null) {
        await deleteSavedBowl(token, savedId)
        setSavedId(null)
      } else {
        const { saved_bowl } = await saveBowl(token, {
          ai_generated_name: bowl.name,
          custom_name: name === bowl.name ? null : name,
          ingredients,
        })
        setSavedId(saved_bowl.id)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : isSaved ? 'Unable to remove saved bowl.' : 'Unable to save bowl.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className={[styles.result, className].filter(Boolean).join(' ')}>
      <BowlCard bowl={bowl} name={name} onEditName={openNameEditor}
        onSave={() => { void save() }} isSaving={isSaving} isSaved={isSaved} />
      <ErrorMessage message={error} />
      <Modal isOpen={editing} title="Edit Bowl name" onClose={() => setEditing(false)}
        onConfirm={confirmName} confirmDisabled={!draftName.trim() || draftName.trim() === name}>
        <label className="visually-hidden" htmlFor="generated-bowl-name">Bowl name</label>
        <input id="generated-bowl-name" className={`form-control ${styles.nameInput}`}
          value={draftName} onChange={event => setDraftName(event.target.value)} maxLength={120} required autoFocus />
      </Modal>
    </div>
  )
}

export default GeneratedBowlResult

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Button from '../../components/Button'
import ContentCard from '../../components/ContentCard'
import ErrorMessage from '../../components/ErrorMessage'
import AppHeader from '../../components/layout/AppHeader'
import Modal from '../../components/Modal'
import PageTitle from '../../components/PageTitle'
import { useAuth } from '../../context/auth/useAuth'
import profileAvatar from '../../assets/avatars/lilac-rice-bowl.webp'
import type { UpdateCurrentUserPayload } from '../../types/auth'
import styles from './MyProfile.module.css'

function PasswordField({ id, label, value, onChange, autoComplete }: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}:</label>
      <div className={styles.passwordInput}>
        <input id={id} className="form-control" type={visible ? 'text' : 'password'} autoComplete={autoComplete} value={value} onChange={event => onChange(event.target.value)} />
        <button type="button" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(!visible)}>
          <i className={`bi ${visible ? 'bi-eye' : 'bi-eye-slash'}`} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function MyProfilePage() {
  const { currentUser, updateCurrentUser, deleteCurrentUser } = useAuth()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function openEdit() {
    if (!currentUser) return
    setUsername(currentUser.username)
    setEmail(currentUser.email)
    setCurrentPassword('')
    setNewPassword('')
    setError('')
    setDialog('edit')
  }

  function closeDialog() {
    if (submitting) return
    setDialog(null)
    setError('')
    setCurrentPassword('')
    setNewPassword('')
  }

  async function saveProfile() {
    if (!currentUser || submitting) return
    setError('')
    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters long.')
      return
    }
    if (currentPassword || newPassword) {
      if (!currentPassword || newPassword.length < 8) {
        setError('Enter your current password and a new password of at least 8 characters.')
        return
      }
    }
    const payload: UpdateCurrentUserPayload = {}
    if (username.trim() !== currentUser.username) payload.username = username.trim()
    if (email.trim() !== currentUser.email) payload.email = email.trim()
    if (newPassword) {
      payload.current_password = currentPassword
      payload.new_password = newPassword
    }
    if (!Object.keys(payload).length) return
    setSubmitting(true)
    try {
      await updateCurrentUser(payload)
      setDialog(null)
      setCurrentPassword('')
      setNewPassword('')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to update your profile.')
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteAccount() {
    if (submitting) return
    setSubmitting(true)
    setError('')
    try {
      await deleteCurrentUser()
      navigate('/', { replace: true })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to delete your account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.page}>
      <AppHeader variant="private" />
      <main className={styles.content}>
        <PageTitle title="Profile" />
        {currentUser ? <>
          <ContentCard className={styles.card}>
            <img className={styles.avatar} src={profileAvatar} alt="" width={104} height={104} />
            <h2>{currentUser.username}</h2>
            <div className={styles.email}>
              <span>Email:</span>
              <p>{currentUser.email}</p>
            </div>
          </ContentCard>
          <div className={styles.actions}>
            <Button size="L" variant="primary" weight="bold" fullWidth icon={<i className="bi bi-pencil-square" />} onClick={openEdit}>Edit Profile</Button>
            <Button size="L" variant="tertiary" weight="bold" fullWidth className={styles.deleteButton} icon={<i className="bi bi-trash" />} onClick={() => { setError(''); setDialog('delete') }}>Delete Account</Button>
          </div>
        </> : <p role="status">Profile unavailable.</p>}
      </main>

      <Modal isOpen={dialog === 'edit'} title="Edit Profile" onClose={closeDialog}
        onConfirm={() => { void saveProfile() }} isSubmitting={submitting}>
        <div className={styles.fields}>
          <div className={styles.field}>
            <label htmlFor="profile-username">Username:</label>
            <input id="profile-username" className="form-control" value={username} onChange={event => setUsername(event.target.value)} minLength={3} required />
          </div>
          <div className={styles.field}>
            <label htmlFor="profile-email">Email:</label>
            <input id="profile-email" className="form-control" type="email" value={email} onChange={event => setEmail(event.target.value)} required />
          </div>
          <PasswordField id="profile-current-password" label="Current Password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
          <PasswordField id="profile-new-password" label="New Password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" />
          <ErrorMessage message={error} />
        </div>
      </Modal>

      <Modal isOpen={dialog === 'delete'} title="Delete Account" className={styles.deleteModal} onClose={closeDialog}
        onConfirm={() => { void deleteAccount() }} isSubmitting={submitting} submittingLabel="Deleting…">
        <div className={styles.warning}>
          <div className={styles.warningIcon}><i className="bi bi-exclamation-triangle" aria-hidden="true" /></div>
          <h3>Are you sure?</h3>
          <p>Deleting your account will:</p>
          <ul>
            <li><i className="bi bi-feather" aria-hidden="true" /> Remove access to your saved ingredients</li>
            <li><i className="bi bi-heart" aria-hidden="true" /> Remove access to your saved bowls</li>
          </ul>
          <ErrorMessage message="This action cannot be undone" />
          <ErrorMessage message={error} />
        </div>
      </Modal>
    </div>
  )
}

export default MyProfilePage

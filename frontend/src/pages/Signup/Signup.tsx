import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import Button from '../../components/Button'
import ContentCard from '../../components/ContentCard'
import ErrorMessage from '../../components/ErrorMessage'
import AppHeader from '../../components/layout/AppHeader'
import PageTitle from '../../components/PageTitle'
import { register } from '../../services/authService'
import styles from './Signup.module.css'

type PasswordFieldProps = {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  minLength?: number
}

function PasswordField({ id, label, placeholder, value, onChange, minLength }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}:</label>
      <div className={styles.inputWrap}>
        <i className="bi bi-lock" aria-hidden="true" />
        <input id={id} type={visible ? 'text' : 'password'} autoComplete="new-password" placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} minLength={minLength} required />
        <button type="button" className={styles.visibility} aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(!visible)}>
          <i className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function SignupPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return
    setError('')
    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters long.')
      return
    }
    if (password !== confirmation) {
      setError('Passwords do not match.')
      return
    }
    setIsSubmitting(true)
    try {
      await register({ username: username.trim(), email: email.trim(), password })
      navigate('/login', { replace: true, state: { registeredEmail: email.trim() } })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to create your account.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className={styles.page}>
      <AppHeader variant="public" />
      <main className={styles.content}>
        <PageTitle title="Sign Up" />
        <ContentCard className={styles.card}>
          <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.field}>
              <label htmlFor="signup-username">Username:</label>
              <div className={styles.inputWrap}>
                <i className="bi bi-person" aria-hidden="true" />
                <input id="signup-username" type="text" autoComplete="username" placeholder="username" value={username} onChange={event => setUsername(event.target.value)} minLength={3} required />
              </div>
            </div>
            <div className={styles.field}>
              <label htmlFor="signup-email">Email:</label>
              <div className={styles.inputWrap}>
                <i className="bi bi-envelope" aria-hidden="true" />
                <input id="signup-email" type="email" autoComplete="email" placeholder="youremail@email.com" value={email} onChange={event => setEmail(event.target.value)} required />
              </div>
            </div>
            <PasswordField id="signup-password" label="Password" placeholder="Create a password" value={password} onChange={setPassword} minLength={8} />
            <PasswordField id="signup-confirm-password" label="Confirm Password" placeholder="Confirm the password" value={confirmation} onChange={setConfirmation} />
            <ErrorMessage message={error} />
            <Button type="submit" variant="primary" size="M" weight="regular" fullWidth disabled={isSubmitting}>
              {isSubmitting ? 'Creating Account…' : 'Create Account'}
            </Button>
          </form>
        </ContentCard>
        <p className={styles.login}>Already have an account? <Link to="/login">Log in</Link></p>
      </main>
    </div>
  )
}

export default SignupPage

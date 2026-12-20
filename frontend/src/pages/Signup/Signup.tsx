import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import Button from '../../components/Button'
import AboutLink from '../../components/AboutLink'
import ContentCard from '../../components/ContentCard'
import ErrorMessage from '../../components/ErrorMessage'
import AppHeader from '../../components/layout/AppHeader'
import PasswordField from '../../components/PasswordField'
import PageTitle from '../../components/PageTitle'
import { register } from '../../services/authService'
import styles from './Signup.module.css'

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
            <PasswordField id="signup-password" label="Password" placeholder="Create a password" value={password} onChange={setPassword} autoComplete="new-password" minLength={8} required />
            <PasswordField id="signup-confirm-password" label="Confirm Password" placeholder="Confirm the password" value={confirmation} onChange={setConfirmation} autoComplete="new-password" required />
            <ErrorMessage message={error} />
            <Button type="submit" variant="primary" size="M" weight="regular" fullWidth disabled={isSubmitting}>
              {isSubmitting ? 'Creating Account…' : 'Create Account'}
            </Button>
          </form>
        </ContentCard>
        <p className={styles.login}>Already have an account? <Link to="/login">Log in</Link></p>
        <AboutLink />
      </main>
    </div>
  )
}

export default SignupPage

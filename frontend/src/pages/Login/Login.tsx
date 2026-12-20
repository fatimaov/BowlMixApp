import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import Button from '../../components/Button'
import AboutLink from '../../components/AboutLink'
import ContentCard from '../../components/ContentCard'
import ErrorMessage from '../../components/ErrorMessage'
import AppHeader from '../../components/layout/AppHeader'
import PageTitle from '../../components/PageTitle'
import { useAuth } from '../../context/auth/useAuth'
import styles from './Login.module.css'

function LoginPage() {
  const { login, isAuthenticated, isLoading, error } = useAuth()
  const location = useLocation()
  const registeredEmail = (location.state as { registeredEmail?: string } | null)?.registeredEmail
  const [email, setEmail] = useState(registeredEmail ?? '')
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!isAuthenticated) return
    const from = (location.state as { from?: { pathname?: string; search?: string; hash?: string } } | null)?.from
    const destination = from?.pathname?.startsWith('/app/')
      ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
      : '/app/generator-dashboard'
    navigate(destination, { replace: true })
  }, [isAuthenticated, location.state, navigate])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLoading) return
    setSubmitted(true)
    void login(email.trim(), password)
  }

  return (
    <div className={styles.page}>
      <AppHeader variant="public" />
      <main className={styles.content}>
        <PageTitle title="Log In" />
        {registeredEmail && <p className={styles.registered} role="status">Account created. You can now log in.</p>}
        <ContentCard className={styles.card}>
          <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.field}>
              <label htmlFor="login-email">Email:</label>
              <input id="login-email" className="form-control" type="email" autoComplete="email" placeholder="youremail@email.com" value={email} onChange={event => setEmail(event.target.value)} required />
            </div>
            <div className={styles.field}>
              <label htmlFor="login-password">Password:</label>
              <input id="login-password" className="form-control" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} required />
            </div>
            {submitted && <ErrorMessage message={error ?? undefined} />}
            <Button type="submit" variant="primary" size="M" weight="regular" fullWidth disabled={isLoading}>
              {isLoading && submitted ? 'Logging in…' : 'Log In'}
            </Button>
          </form>
        </ContentCard>
        <p className={styles.signup}>Don’t have an account? <Link to="/signup">Sign up</Link></p>
        <AboutLink />
      </main>
    </div>
  )
}

export default LoginPage

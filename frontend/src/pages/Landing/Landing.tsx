import styles from './Landing.module.css'
import { Link } from 'react-router-dom'
import Button from '../../components/Button'
import Logo from '../../components/Logo'
import AboutLink from '../../components/AboutLink'

function LandingPage() {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <Logo variant="vertical" />
        <p className={styles.intro}>Fast, flexible bowl inspiration built around your ingredients.</p>

        <div className={styles.actions}>
          <Button as="link" to="/demo" variant="primary" size="L" fullWidth>Try Demo</Button>
          <Button as="link" to="/signup" variant="tertiary" size="M" weight="regular" fullWidth>Sign Up</Button>
        </div>

        <p className={styles.login}>
          Already have an account?{' '}
          <Link to="/login" className={styles.loginLink}> Log in</Link>
        </p>

        <hr className={styles.divider} />

        <ul className={styles.features} aria-label="BowlMix features">
          <li><span aria-hidden="true">✨</span> Generate in seconds</li>
          <li><span aria-hidden="true">🥗</span> Use your own ingredients</li>
          <li><span aria-hidden="true">🎲</span> Discover new combinations</li>
        </ul>
        <AboutLink />
      </div>
    </main>
  )
}

export default LandingPage

import { useId, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'

import Button from '../../Button'
import Logo from '../../Logo'
import { useAuth } from '../../../context/auth/useAuth'
import styles from './AppHeader.module.css'

export type AppHeaderVariant = 'public' | 'private'

export type AppHeaderProps = {
  variant?: AppHeaderVariant
  className?: string
}

const navigation = [
  { label: 'Dashboard', to: '/app/generator-dashboard', icon: 'bi-house-door' },
  { label: 'My Ingredients', to: '/app/my-ingredients', icon: 'bi-feather' },
  { label: 'Saved Bowls', to: '/app/saved-bowls', icon: 'bi-heart' },
  { label: 'Profile', to: '/app/profile', icon: 'bi-person' },
  { label: 'About BowlMix', to: '/about', icon: 'bi-info-circle' },
]

function PrivateMenu() {
  const menuId = `app-menu-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const closeRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  function closeMenu() {
    closeRef.current?.click()
  }

  function handleLogout() {
    closeMenu()
    navigate('/', { replace: true, state: { logoutRequested: true } })
  }

  return (
    <>
      <button
        type="button"
        className={styles.menuToggle}
        data-bs-toggle="offcanvas"
        data-bs-target={`#${menuId}`}
        aria-controls={menuId}
        aria-label="Open navigation menu"
      >
        <i className="bi bi-list" aria-hidden="true" />
      </button>

      <div
        className={`offcanvas offcanvas-end ${styles.drawer}`}
        tabIndex={-1}
        id={menuId}
        aria-labelledby={`${menuId}-title`}
      >
        <div className={styles.drawerHeader}>
          <div id={`${menuId}-title`}><Logo variant="horizontal" alt="BowlMix navigation" /></div>
          <button
            ref={closeRef}
            type="button"
            className={styles.closeButton}
            data-bs-dismiss="offcanvas"
            aria-label="Close navigation menu"
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>
        <nav className={styles.drawerNav} aria-label="App navigation">
          {navigation.map(({ label, to, icon }) => (
            <NavLink
              key={to}
              to={to}
              state={to === '/about' ? { aboutFrom: pathname } : undefined}
              onClick={closeMenu}
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
            >
              <i className={`bi ${icon}`} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
          <button type="button" className={styles.logout} onClick={handleLogout}>
            <i className="bi bi-box-arrow-right" aria-hidden="true" />
            Log Out
          </button>
        </nav>
      </div>
    </>
  )
}

function AppHeader({ variant = 'public', className }: AppHeaderProps) {
  const navigate = useNavigate()
  const { pathname, state } = useLocation()
  const { isAuthenticated, isLoading } = useAuth()

  function goBack() {
    if (pathname === '/about' && state?.aboutFrom && window.history.state?.idx) {
      navigate(-1)
      return
    }
    if (isAuthenticated) {
      navigate('/app/generator-dashboard', { replace: true })
      return
    }

    if (pathname === '/login' || !window.history.state?.idx) {
      navigate('/', { replace: true })
      return
    }

    navigate(-1)
  }

  return (
    <header className={[styles.header, className].filter(Boolean).join(' ')}>
      <Link to={variant === 'private' ? '/app/generator-dashboard' : '/'} className={styles.brand}>
        <Logo variant="horizontal" alt="BowlMix" />
      </Link>
      {variant === 'public'
        ? <Button onClick={goBack} disabled={isLoading} variant="tertiary" size="S" weight="regular" fixedWidth>Go Back</Button>
        : <PrivateMenu />}
    </header>
  )
}

export default AppHeader

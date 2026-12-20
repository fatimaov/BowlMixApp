import { Link, useLocation } from 'react-router-dom'

import styles from './AboutLink.module.css'

export default function AboutLink() {
  const { pathname } = useLocation()
  return (
    <div className={styles.link}>
      <Link to="/about" state={{ aboutFrom: pathname }}>
        <i className="bi bi-info-circle" aria-hidden="true" />
        About BowlMix
      </Link>
    </div>
  )
}

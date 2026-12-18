import type { HTMLAttributes } from 'react'

import styles from './BowlCardSkeleton.module.css'

export type BowlCardSkeletonProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'>

function BowlCardSkeleton({ className, ...skeletonProps }: BowlCardSkeletonProps) {
  const classes = [styles.card, className].filter(Boolean).join(' ')

  return (
    <div {...skeletonProps} className={classes} role="status" aria-label="Generating bowls">
      <div className={`${styles.placeholders} placeholder-glow`} aria-hidden="true">
        <span className={`placeholder ${styles.title}`} />
        <span className={`placeholder ${styles.fingerprint}`} />
        <div className={styles.ingredients}>
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} className={`placeholder ${styles.line}`} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default BowlCardSkeleton

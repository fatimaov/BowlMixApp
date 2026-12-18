import type { HTMLAttributes, ReactNode } from 'react'

import styles from './ContentCard.module.css'

export type ContentCardProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  children?: ReactNode
}

function ContentCard({ children, className, ...cardProps }: ContentCardProps) {
  const classNames = [styles.card, className].filter(Boolean).join(' ')

  return (
    <div className={classNames} {...cardProps}>
      {children}
    </div>
  )
}

export default ContentCard

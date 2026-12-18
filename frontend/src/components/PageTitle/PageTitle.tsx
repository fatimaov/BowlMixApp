import type { HTMLAttributes } from 'react'

import styles from './PageTitle.module.css'

export type PageTitleProps = Omit<HTMLAttributes<HTMLHeadingElement>, 'children'> & {
  title: string
}

function PageTitle({ className, title, ...headingProps }: PageTitleProps) {
  const classNames = [styles.title, className].filter(Boolean).join(' ')

  return (
    <h1 className={classNames} {...headingProps}>
      {title}
    </h1>
  )
}

export default PageTitle

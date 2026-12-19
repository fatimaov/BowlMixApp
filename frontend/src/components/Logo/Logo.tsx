import type { HTMLAttributes } from 'react'

import verticalLogo from '../../assets/logo/vertical-default-color-tagline.svg'
import horizontalLogo from '../../assets/logo/horizontal-default-color.svg'
import styles from './Logo.module.css'

export type LogoVariant = 'vertical' | 'horizontal'

export type LogoProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  alt?: string
  variant?: LogoVariant
}

/*
 * The vertical logo is used on the landing page and the horizontal logo in headers.
 */
function Logo({ alt = 'BowlMix — Bowl Your Way', variant = 'horizontal', className, ...props }: LogoProps) {
  const classes = [styles.logo, styles[variant], className].filter(Boolean).join(' ')

  return (
    <span {...props} className={classes}>
      <img
        src={variant === 'vertical' ? verticalLogo : horizontalLogo}
        alt={alt}
        {...(variant === 'vertical' ? { width: 1055, height: 1004, loading: 'eager' as const, fetchPriority: 'high' as const } : {})}
      />
    </span>
  )
}

export default Logo

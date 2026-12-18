import {
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'
import { Link, type LinkProps } from 'react-router-dom'

import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'ai'
export type ButtonSize = 'L' | 'M' | 'S'
export type ButtonWeight = 'regular' | 'medium' | 'bold'

type ButtonBaseProps = {
  children: ReactNode
  icon?: ReactNode
  fullWidth?: boolean
  fixedWidth?: boolean
  size?: ButtonSize
  variant?: ButtonVariant
  weight?: ButtonWeight
}

type ButtonModeProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  as?: 'button'
  type?: 'button' | 'submit'
}

type LinkModeProps = Omit<LinkProps, 'type'> & {
  as: 'link'
}

export type ButtonProps = ButtonBaseProps & (ButtonModeProps | LinkModeProps)

/*
 * Future implementation notes:
 * - Support the primary, secondary, tertiary, and AI visual variants.
 * - Support L, M, and S button sizes.
 * - Support regular, medium, and bold font weights.
 * - Render the optional icon alongside the button label.
 * - Render as either a native button or a React Router Link via the `as` prop.
 * - Support `to` for React Router links and `type` (`button` or `submit`) for native buttons.
 * - Forward the corresponding native button or React Router Link props and event handlers.
 * - Apply the scoped CSS Module classes for each variant and size.
 */
function Button({ children, icon, fullWidth = false, fixedWidth = false, size, variant = 'primary', weight = 'bold', className, as = 'button', ...props }: ButtonProps) {
  const resolvedSize = size ?? (variant === 'ai' ? 'S' : 'M')
  const buttonClassName = [styles.button, styles[variant], styles[`size${resolvedSize}`], styles[weight], variant !== 'ai' && (fullWidth ? styles.fullWidth : fixedWidth && styles.fixedWidth), className].filter(Boolean).join(' ')
  const buttonIcon = icon ?? (variant === 'ai' ? <i className="bi bi-stars" /> : null)
  const content = <>{buttonIcon && <span className={styles.icon} aria-hidden="true">{buttonIcon}</span>}{variant !== 'ai' && children}</>
  const accessibleLabel = props['aria-label'] ?? (variant === 'ai' ? (typeof children === 'string' ? children : 'AI suggestions') : undefined)

  if (as === 'link') {
    return <Link {...(props as LinkProps)} aria-label={accessibleLabel} className={buttonClassName}>{content}</Link>
  }

  const { type = 'button', ...buttonProps } = props as ButtonModeProps

  return <button type={type} {...buttonProps} aria-label={accessibleLabel} className={buttonClassName}>{content}</button>
}

export default Button

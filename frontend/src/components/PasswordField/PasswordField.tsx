import { useState } from 'react'

import styles from './PasswordField.module.css'

export type PasswordFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
  placeholder?: string
  minLength?: number
  required?: boolean
}

function PasswordField({ id, label, value, onChange, autoComplete, placeholder, minLength, required = false }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}:</label>
      <div className={styles.inputWrap}>
        <i className="bi bi-lock" aria-hidden="true" />
        <input id={id} type={visible ? 'text' : 'password'} autoComplete={autoComplete}
          placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)}
          minLength={minLength} required={required} />
        <button type="button" className={styles.visibility} aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={visible} onClick={() => setVisible(!visible)}>
          <i className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export default PasswordField

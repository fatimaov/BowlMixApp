import styles from './AvailabilitySwitch.module.css'

export type AvailabilitySwitchProps = {
  checked: boolean
  onChange: (available: boolean) => void
  ariaLabel: string
  label?: string
  disabled?: boolean
}

function AvailabilitySwitch({ checked, onChange, ariaLabel, label, disabled }: AvailabilitySwitchProps) {
  return (
    <label className={`form-check form-switch ${styles.switch}`}>
      <input className="form-check-input" type="checkbox" role="switch"
        aria-label={ariaLabel} checked={checked} disabled={disabled}
        onChange={event => onChange(event.currentTarget.checked)} />
      {label && <span>{label}</span>}
    </label>
  )
}

export default AvailabilitySwitch

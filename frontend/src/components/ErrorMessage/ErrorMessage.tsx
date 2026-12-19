import styles from './ErrorMessage.module.css'

export type ErrorMessageProps = {
  message?: string
}

function ErrorMessage({ message }: ErrorMessageProps) {
  if (!message) return null
  return (
    <div className={`alert ${styles.error}`} role="alert">
      <i className="bi bi-exclamation-circle" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

export default ErrorMessage

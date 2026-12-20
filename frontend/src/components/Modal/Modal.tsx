import { useEffect, useId, useRef, type ReactNode } from 'react'
import Button from '../Button'

import styles from './Modal.module.css'

export type ModalProps = {
  isOpen?: boolean
  title?: ReactNode
  children?: ReactNode
  onClose?: () => void
  onConfirm?: () => void
  confirmLabel?: string
  cancelLabel?: string
  isSubmitting?: boolean
  confirmDisabled?: boolean
  className?: string
  submittingLabel?: string
}

/*
 * Future behavior: Modal will be a reusable shared component for confirmation
 * dialogs and form dialogs. It will render the modal overlay, modal card, title,
 * close X button, content area, and optional action buttons. The parent
 * component will control whether the modal is open and pass modal content
 * through children, which may be text, a form, icons, warnings, or any custom
 * JSX. The parent will pass onClose for closing/cancel behavior and may pass
 * onConfirm for actions such as saving an edited ingredient, deleting an
 * account, editing a bowl name, or confirming navigation away. The modal should
 * eventually support configurable labels like confirmLabel and cancelLabel,
 * along with a confirm button variant for destructive actions.
 */
function Modal({ isOpen = false, title, children, onClose, onConfirm, confirmLabel = 'Confirm', cancelLabel = 'Cancel', isSubmitting = false, confirmDisabled = false, className, submittingLabel = 'Saving…' }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const node = dialog.current
    if (!isOpen || !node) return
    node.showModal()
    return () => node.close()
  }, [isOpen])

  if (!isOpen) return null
  function close() {
    if (!isSubmitting) onClose?.()
  }

  return (
    <dialog ref={dialog} className={[styles.dialog, className].filter(Boolean).join(' ')} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className={`modal-dialog ${styles.dialogContent}`}>
        <form className="modal-content" onSubmit={event => { event.preventDefault(); onConfirm?.() }}>
          <div className="modal-header">
            <h2 className="modal-title" id={titleId}>{title}</h2>
            <button type="button" className="btn-close" aria-label="Close dialog" onClick={close} disabled={isSubmitting} />
          </div>
          <div className="modal-body">{children}</div>
          <div className="modal-footer">
            <Button variant="secondary" size="M" weight="regular" fixedWidth onClick={close} disabled={isSubmitting}>{cancelLabel}</Button>
            <Button type="submit" variant="primary" size="M" weight="regular" fixedWidth disabled={isSubmitting || confirmDisabled}>{isSubmitting ? submittingLabel : confirmLabel}</Button>
          </div>
        </form>
      </div>
    </dialog>
  )
}

export default Modal

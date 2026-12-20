import type { ReactNode } from 'react'
import styles from './InfoBox.module.css'

export type InfoBoxProps = { children: ReactNode }

function InfoBox({ children }: InfoBoxProps) {
  return <div className={`alert ${styles.info}`}>{children}</div>
}

export default InfoBox

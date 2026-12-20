import GeneratedBowlResult from '../../bowls/GeneratedBowlResult'
import BowlCardSkeleton from '../../bowls/BowlCardSkeleton'
import Button from '../../Button'
import type { Bowl } from '../../../types/bowl'
import styles from './BuildModeResult.module.css'

export type BuildModeResultProps = {
  bowl: Bowl | null
  isLoading: boolean
  onEdit: () => void
  onStartNew: () => void
}

function BuildModeResult({ bowl, isLoading, onEdit, onStartNew }: BuildModeResultProps) {
  return (
    <div className={styles.result}>
      <div className={styles.card} aria-busy={isLoading}>
        {isLoading ? <BowlCardSkeleton aria-label="Building bowl" /> : bowl && <GeneratedBowlResult bowl={bowl} />}
      </div>
      <div className={styles.actions}>
        <Button className={styles.editButton} variant="tertiary" size="L" weight="regular" fullWidth
          icon={<i className="bi bi-pencil-square" />} disabled={isLoading || !bowl} onClick={onEdit}>Edit Bowl</Button>
        <Button variant="tertiary" size="M" weight="regular" fullWidth
          icon={<i className="bi bi-arrow-repeat" />} disabled={isLoading} onClick={onStartNew}>Start new bowl</Button>
      </div>
    </div>
  )
}

export default BuildModeResult

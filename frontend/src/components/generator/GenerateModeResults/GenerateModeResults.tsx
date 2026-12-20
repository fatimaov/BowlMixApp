import GeneratedBowlResult from '../../bowls/GeneratedBowlResult'
import BowlCardSkeleton from '../../bowls/BowlCardSkeleton'
import BowlCarousel from '../../bowls/BowlCarousel'
import Button from '../../Button'
import type { Bowl } from '../../../types/bowl'
import styles from './GenerateModeResults.module.css'

export type GenerateModeResultsProps = {
  bowls: Bowl[]
  isLoading: boolean
  resultVersion: number
  onRegenerate: () => void
  onEdit: () => void
  onStartNew: () => void
}

function GenerateModeResults({ bowls, isLoading, resultVersion, onRegenerate, onEdit, onStartNew }: GenerateModeResultsProps) {
  return (
    <div className={styles.result}>
      <div aria-busy={isLoading}>
        {isLoading ? <BowlCardSkeleton aria-label="Generating bowls" />
          : <BowlCarousel key={resultVersion} bowls={bowls} renderCard={bowl => <GeneratedBowlResult bowl={bowl} />} />}
      </div>
      <div className={styles.actions}>
        <Button size="L" fullWidth disabled={isLoading} onClick={onRegenerate}>Regenerate 3 Bowls</Button>
        <Button className={styles.edit} variant="tertiary" size="L" weight="regular" fullWidth disabled={isLoading}
          icon={<i className="bi bi-pencil-square" />} onClick={onEdit}>Edit Constraints</Button>
        <Button variant="tertiary" size="M" weight="regular" fullWidth disabled={isLoading}
          icon={<i className="bi bi-arrow-repeat" />} onClick={onStartNew}>Start new generation</Button>
      </div>
    </div>
  )
}

export default GenerateModeResults

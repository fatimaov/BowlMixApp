import { useEffect, useRef } from 'react'

import GeneratedBowlResult from '../../bowls/GeneratedBowlResult'
import BowlCardSkeleton from '../../bowls/BowlCardSkeleton'
import BowlCarousel from '../../bowls/BowlCarousel'
import Button from '../../Button'
import ErrorMessage from '../../ErrorMessage'
import type { Bowl } from '../../../types/bowl'
import styles from './GenerateModeResults.module.css'

export type GenerateModeResultsProps = {
  bowls: Bowl[]
  isLoading: boolean
  resultVersion: number
  error: string
  onRegenerate: () => void
  onEdit: () => void
  onStartNew: () => void
}

function GenerateModeResults({ bowls, isLoading, resultVersion, error, onRegenerate, onEdit, onStartNew }: GenerateModeResultsProps) {
  const resultRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!error) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    resultRef.current?.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })
  }, [error])

  return (
    <div className={styles.result} ref={resultRef}>
      <ErrorMessage message={error} />
      <div aria-busy={isLoading}>
        {isLoading && <BowlCardSkeleton aria-label="Generating bowls" />}
        {!!bowls.length && <div hidden={isLoading}>
          <BowlCarousel key={resultVersion} bowls={bowls} renderCard={bowl => <GeneratedBowlResult bowl={bowl} />} />
        </div>}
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

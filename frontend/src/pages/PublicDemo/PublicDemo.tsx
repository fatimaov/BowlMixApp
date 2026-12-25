import { useState } from 'react'

import AppHeader from '../../components/layout/AppHeader'
import BowlCarousel from '../../components/bowls/BowlCarousel'
import BowlCardSkeleton from '../../components/bowls/BowlCardSkeleton'
import Button from '../../components/Button'
import ContentCard from '../../components/ContentCard'
import PageTitle from '../../components/PageTitle'
import bowlPhoto from '../../assets/bowl-photo-840.webp'
import { generateDemoBowls } from '../../services/demoService'
import type { Bowl } from '../../types/bowl'
import styles from './PublicDemo.module.css'

function PublicDemoPage() {
  const [bowls, setBowls] = useState<Bowl[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [hasStarted, setHasStarted] = useState(false)

  async function handleGenerate() {
    if (isLoading) return
    setHasStarted(true)
    setIsLoading(true)
    setError('')
    const minimumLoadingTime = new Promise<void>(resolve => window.setTimeout(resolve, 600))
    try {
      const data = await generateDemoBowls()
      await minimumLoadingTime
      if (!data.bowls.length) throw new Error('No bowls were generated. Please try again.')
      setBowls(data.bowls)
    } catch (error) {
      await minimumLoadingTime
      setError(error instanceof Error ? error.message : 'Unable to generate demo bowls.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <AppHeader variant="public" />
      <main>
        {hasStarted ? (
          <div className={`${styles.content} ${styles.results}`}>
            <section aria-label="Generated bowls" aria-busy={isLoading}>
              {isLoading ? <BowlCardSkeleton /> : bowls.length > 0 && <BowlCarousel bowls={bowls} />}
            </section>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <Button size="L" fullWidth onClick={handleGenerate} disabled={isLoading}>
              {isLoading && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
              {isLoading ? 'Generating 3 bowls…' : bowls.length ? 'Regenerate 3 Bowls' : 'Try Again'}
            </Button>
            <p className={styles.caption}>Unlock saved bowls and personalized ingredients.</p>
            <Button as="link" to="/signup" variant="tertiary" size="M" weight="regular" fullWidth>Sign Up</Button>
          </div>
        ) : <>
        <div className={styles.content}>
          <PageTitle title="Public Demo" />
          <ContentCard className={styles.intro} role="region" aria-labelledby="demo-intro-title">
            <h2 id="demo-intro-title">Generate your next bowl</h2>
            <p>Stop wondering what to eat.</p>
            <p>Generate fresh bowl ideas in seconds and discover combinations you might not have considered.</p>
            <p>Quick, flexible, and built to inspire your next meal.</p>
            <p>No account required.</p>
          </ContentCard>
          <Button size='L' fullWidth onClick={handleGenerate} disabled={isLoading}>
            Generate 3 Bowls
          </Button>
        </div>
        <img
          className={styles.photo}
          src={bowlPhoto}
          alt="Colorful bowls of fresh ingredients"
          fetchPriority="high"
        />
        </>}
      </main>
    </div>
  )
}

export default PublicDemoPage

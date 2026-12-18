import { useState } from 'react'

import AppHeader from '../../components/layout/AppHeader'
import Button from '../../components/Button'
import ContentCard from '../../components/ContentCard'
import PageTitle from '../../components/PageTitle'
import bowlPhoto from '../../assets/luisa-brimble-2RrBE90w0T8-unsplash.webp'
import { generateDemoBowls } from '../../services/demoService'
import type { Bowl } from '../../types/bowl'
import styles from './PublicDemo.module.css'

function PublicDemoPage() {
  const [bowls, setBowls] = useState<Bowl[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleGenerate() {
    if (isLoading) return
    setIsLoading(true)
    setError('')
    try {
      const data = await generateDemoBowls()
      setBowls(data.bowls)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to generate demo bowls.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <AppHeader variant="public" />
      <main>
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
            {isLoading ? 'Generating…' : bowls.length ? 'Generate 3 Bowls Again' : 'Generate 3 Bowls'}
          </Button>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {bowls.length > 0 && (
            <section className={styles.results} aria-label="Generated bowls" aria-live="polite">
              {bowls.map((bowl, index) => (
                <article key={`${bowl.name}-${index}`} className={styles.result}>
                  <h2>{bowl.name}</h2>
                  {Object.entries(bowl.ingredients).map(([category, ingredients]) => ingredients.length > 0 && (
                    <p key={category}>
                      <strong>{category.replaceAll('_', ' ')} </strong>
                      {ingredients.map(ingredient => ingredient.name).join(', ')}
                    </p>
                  ))}
                </article>
              ))}
            </section>
          )}
        </div>
        <img className={styles.photo} src={bowlPhoto} alt="Colorful bowls of fresh ingredients" />
      </main>
    </div>
  )
}

export default PublicDemoPage

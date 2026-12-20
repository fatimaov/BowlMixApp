import AppHeader from '../../components/layout/AppHeader'
import ContentCard from '../../components/ContentCard'
import PageTitle from '../../components/PageTitle'
import styles from './About.module.css'

function AboutPage() {
  return (
    <div className={styles.page}>
      <AppHeader variant="public" />
      <main className={styles.content}>
        <PageTitle title="About BowlMix" />
        <ContentCard className={styles.card}>
          <section>
            <h2>What is BowlMix?</h2>
            <p>BowlMix helps you find quick, flexible bowl ideas. Build a bowl from your ingredients or set constraints and generate three suggestions. You can try the public demo without an account.</p>
            <p>With an account, you can manage ingredient availability, add your own ingredients and save bowls for later.</p>
          </section>
          <section>
            <h2>About the AI</h2>
            <p>AI can suggest ingredient pairings in Build Mode and help name bowls. Bowl composition follows category rules, and the app uses fallback logic when the AI is unavailable or its response is invalid.</p>
            <p>Suggestions may be imperfect. Check ingredients yourself for allergies, dietary needs and food safety. BowlMix does not provide nutritional or medical advice.</p>
            <p>When an external AI provider is enabled, ingredient names and category information used for the request may be sent to that provider.</p>
          </section>
          <section>
            <h2>What data does BowlMix keep?</h2>
            <p>For an account, BowlMix stores your username, email and a password hash. It also stores your custom ingredients, availability settings and saved bowls, including ingredient details at the time you save them.</p>
            <p>Your browser stores a sign-in token to keep you logged in. You can manage your profile or deactivate your account from Profile. Deactivation is a soft delete, so some records may remain stored.</p>
          </section>
          <section>
            <h2>The project</h2>
            <p>BowlMix is a minimum viable product (MVP) exploring a simple way to discover meal combinations. The project is available on <a href="https://github.com/fatimaov/BowlMixApp">GitHub</a>.</p>
            <p>Have a question or suggestion? Email <a href="mailto:fatima.connect00@gmail.com">fatima.connect00@gmail.com</a>.</p>
          </section>
        </ContentCard>
      </main>
    </div>
  )
}

export default AboutPage

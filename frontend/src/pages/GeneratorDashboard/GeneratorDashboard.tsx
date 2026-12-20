import { useState } from 'react'

import AppHeader from '../../components/layout/AppHeader'
import BuildModeWorkflow from '../../components/generator/BuildModeWorkflow'
import GenerateModeWorkflow from '../../components/generator/GenerateModeWorkflow'
import GenerationModeTabs, { type GenerationMode } from '../../components/generator/GenerationModeTabs/GenerationModeTabs'
import styles from './GeneratorDashboard.module.css'

function GeneratorDashboardPage() {
  const [mode, setMode] = useState<GenerationMode>('build')
  return (
    <div className={styles.page}>
      <AppHeader variant="private" />
      <main className={styles.main}>
        <div className={styles.tabs}><GenerationModeTabs mode={mode} onChange={setMode} /></div>
        <div className={styles.workflow} hidden={mode !== 'build'}><BuildModeWorkflow /></div>
        {mode === 'generate' && <GenerateModeWorkflow><p className={styles.pending}>Generate Mode is coming soon.</p></GenerateModeWorkflow>}
      </main>
    </div>
  )
}

export default GeneratorDashboardPage

import { useEffect, useState } from 'react'
import { useBlocker } from 'react-router-dom'

import Modal from '../../components/Modal'
import AppHeader from '../../components/layout/AppHeader'
import BuildModeWorkflow from '../../components/generator/BuildModeWorkflow'
import GenerateModeWorkflow from '../../components/generator/GenerateModeWorkflow'
import GenerationModeTabs, { type GenerationMode } from '../../components/generator/GenerationModeTabs/GenerationModeTabs'
import styles from './GeneratorDashboard.module.css'

function GeneratorDashboardPage() {
  const [mode, setMode] = useState<GenerationMode>('build')
  const [buildDirty, setBuildDirty] = useState(false)
  const [generateDirty, setGenerateDirty] = useState(false)
  const dirty = buildDirty || generateDirty
  const blocker = useBlocker(dirty)

  useEffect(() => {
    if (!dirty) return
    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [dirty])
  return (
    <div className={styles.page}>
      <AppHeader variant="private" />
      <main className={styles.main}>
        <div className={styles.tabs}><GenerationModeTabs mode={mode} onChange={setMode} /></div>
        <div className={styles.workflow} hidden={mode !== 'build'}><BuildModeWorkflow onDirtyChange={setBuildDirty} /></div>
        <div className={styles.workflow} hidden={mode !== 'generate'}><GenerateModeWorkflow onDirtyChange={setGenerateDirty} /></div>
      </main>
      <Modal isOpen={blocker.state === 'blocked'} title="Leave page"
        onClose={() => { if (blocker.state === 'blocked') blocker.reset() }}
        onConfirm={() => { if (blocker.state === 'blocked') blocker.proceed() }}>
        <div className={styles.leavePrompt}>
          <strong>Are you sure you want to leave the page?</strong>
          <p>All changes will be lost.</p>
        </div>
      </Modal>
    </div>
  )
}

export default GeneratorDashboardPage

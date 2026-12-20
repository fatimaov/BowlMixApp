import { useState } from 'react'

import GenerateModeForm, { type GenerateConstraints } from '../GenerateModeForm'
import GenerateModeResults from '../GenerateModeResults'
import { useAuth } from '../../../context/auth/useAuth'
import { generateBowls } from '../../../services/bowlsService'
import type { Bowl } from '../../../types/bowl'
import styles from './GenerateModeWorkflow.module.css'

function GenerateModeWorkflow() {
  const { token } = useAuth()
  const [constraints, setConstraints] = useState<GenerateConstraints>({ locked: [], excluded: [] })
  const [bowls, setBowls] = useState<Bowl[] | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')
  const [resultVersion, setResultVersion] = useState(0)

  async function generate() {
    if (!token || isGenerating) return
    setIsGenerating(true)
    setError('')
    const minimumLoadingTime = new Promise<void>(resolve => window.setTimeout(resolve, 600))
    try {
      const result = await generateBowls(token, {
        locked_ingredient_ids: constraints.locked.map(item => item.id),
        excluded_ingredient_ids: constraints.excluded.map(item => item.id),
      })
      await minimumLoadingTime
      setBowls(result.bowls)
      setResultVersion(value => value + 1)
    } catch (reason) {
      await minimumLoadingTime
      setError(reason instanceof Error ? reason.message : 'Unable to generate bowls.')
      setBowls(null)
    } finally {
      setIsGenerating(false)
    }
  }

  function edit() {
    setBowls(null)
    setError('')
  }

  function startNew() {
    edit()
    setConstraints({ locked: [], excluded: [] })
  }

  return (
    <div className={styles.workflow}>
      {isGenerating || bowls
        ? <GenerateModeResults bowls={bowls ?? []} isLoading={isGenerating} resultVersion={resultVersion}
            onRegenerate={() => { void generate() }} onEdit={edit} onStartNew={startNew} />
        : <GenerateModeForm constraints={constraints} onChange={next => { setConstraints(next); setError('') }}
            onGenerate={() => { void generate() }} error={error} />}
    </div>
  )
}

export default GenerateModeWorkflow

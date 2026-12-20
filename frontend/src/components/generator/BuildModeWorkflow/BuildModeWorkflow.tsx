import { useState } from 'react'

import InfoBox from '../../InfoBox'
import BuildModeForm from '../BuildModeForm'
import BuildModeResult from '../BuildModeResult'
import { useAuth } from '../../../context/auth/useAuth'
import { buildBowl } from '../../../services/bowlsService'
import type { Bowl } from '../../../types/bowl'
import styles from './BuildModeWorkflow.module.css'

function BuildModeWorkflow() {
  const { token } = useAuth()
  const [isBuilding, setIsBuilding] = useState(false)
  const [bowl, setBowl] = useState<Bowl | null>(null)
  const [formKey, setFormKey] = useState(0)
  const [error, setError] = useState('')

  async function build(ids: number[]) {
    if (!token || isBuilding) return
    setIsBuilding(true)
    setError('')
    // Keep fast responses from replacing the skeleton before it is visible.
    const minimumLoadingTime = new Promise<void>(resolve => window.setTimeout(resolve, 600))
    try {
      const result = await buildBowl(token, { selected_ingredient_ids: ids })
      setBowl(result.bowl)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to build bowl.')
    } finally {
      await minimumLoadingTime
      setIsBuilding(false)
    }
  }

  function startNew() {
    setBowl(null)
    setError('')
    setFormKey(value => value + 1)
  }

  return (
    <div className={styles.workflow}>
      <div className={styles.workflow} hidden={isBuilding || !!bowl}>
        <div className={styles.info}>
          <InfoBox>Need ideas? Tap <i className="bi bi-stars" aria-hidden="true" /> for AI suggestions based on your selections.</InfoBox>
        </div>
        <BuildModeForm key={formKey} onBuild={build} isBuilding={isBuilding}
          buildMessage="" buildError={error} onSelectionChange={() => setError('')} />
      </div>
      {(isBuilding || bowl) && <BuildModeResult key={formKey} bowl={bowl} isLoading={isBuilding} onEdit={() => { setBowl(null); setError('') }} onStartNew={startNew} />}
    </div>
  )
}

export default BuildModeWorkflow

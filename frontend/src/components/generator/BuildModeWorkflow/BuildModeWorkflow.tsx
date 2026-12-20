import { useState } from 'react'

import InfoBox from '../../InfoBox'
import BuildModeForm from '../BuildModeForm'
import { useAuth } from '../../../context/auth/useAuth'
import { buildBowl } from '../../../services/bowlsService'
import styles from './BuildModeWorkflow.module.css'

function BuildModeWorkflow() {
  const { token } = useAuth()
  const [isBuilding, setIsBuilding] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function build(ids: number[]) {
    if (!token || isBuilding) return
    setIsBuilding(true)
    setMessage('')
    setError('')
    try {
      const { bowl } = await buildBowl(token, { selected_ingredient_ids: ids })
      setMessage('Built ' + bowl.name + '.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to build bowl.')
    } finally {
      setIsBuilding(false)
    }
  }

  return (
    <div className={styles.workflow}>
      <div className={styles.info}>
        <InfoBox>Need ideas? Tap <i className="bi bi-stars" aria-hidden="true" /> for AI suggestions based on your selections.</InfoBox>
      </div>
      <BuildModeForm onBuild={build} isBuilding={isBuilding} buildMessage={message} buildError={error}
        onSelectionChange={() => { setMessage(''); setError('') }} />
    </div>
  )
}

export default BuildModeWorkflow

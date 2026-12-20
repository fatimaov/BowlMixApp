import styles from './GenerationModeTabs.module.css'

export type GenerationMode = 'build' | 'generate'
export type GenerationModeTabsProps = {
  mode: GenerationMode
  onChange: (mode: GenerationMode) => void
}

function GenerationModeTabs({ mode, onChange }: GenerationModeTabsProps) {
  return (
    <div className={`nav nav-pills ${styles.tabs}`} aria-label="Generation mode">
      {(['build', 'generate'] as const).map(value => (
        <button key={value} type="button" className={`nav-link ${mode === value ? 'active' : ''}`}
          aria-pressed={mode === value} onClick={() => onChange(value)}>
          {value === 'build' ? 'Build Mode' : 'Generate Mode'}
        </button>
      ))}
    </div>
  )
}

export default GenerationModeTabs

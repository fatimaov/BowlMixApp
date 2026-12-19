import type { InputHTMLAttributes } from 'react'
import styles from './SearchInput.module.css'

export type SearchInputProps = InputHTMLAttributes<HTMLInputElement>

function SearchInput({ className, ...inputProps }: SearchInputProps) {
  return (
    <div className={[styles.wrapper, className].filter(Boolean).join(' ')}>
      <input type="search" className="form-control"
        placeholder="Search an ingredient" aria-label="Search an ingredient" {...inputProps} />
      <i className="bi bi-search" aria-hidden="true" />
    </div>
  )
}

export default SearchInput

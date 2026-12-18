import { useRef, useState, type HTMLAttributes, type ReactNode } from 'react'

import type { Bowl } from '../../../types/bowl'
import BowlCard from '../BowlCard'
import styles from './BowlCarousel.module.css'

export type BowlCarouselProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  bowls: Bowl[]
  renderCard?: (bowl: Bowl, index: number) => ReactNode
}

function BowlCarousel({ bowls, renderCard, className, 'aria-label': label = 'Bowl results', ...props }: BowlCarouselProps) {
  const track = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const hasMultiple = bowls.length > 1

  function slideOffset(index: number) {
    const slides = track.current?.children
    if (!slides?.[index] || !slides[0]) return 0
    return (slides[index] as HTMLElement).offsetLeft - (slides[0] as HTMLElement).offsetLeft
  }

  function showSlide(index: number) {
    if (!track.current) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.current.scrollTo({ left: slideOffset(index), behavior: reducedMotion ? 'instant' : 'smooth' })
  }

  function updateActiveSlide() {
    if (!track.current) return
    const left = track.current.scrollLeft
    let nearest = 0
    for (let index = 1; index < bowls.length; index++) {
      if (Math.abs(slideOffset(index) - left) < Math.abs(slideOffset(nearest) - left)) nearest = index
    }
    setActiveIndex(nearest)
  }

  if (!bowls.length) return null

  return (
    <div {...props} className={[styles.wrapper, className].filter(Boolean).join(' ')} role="region" aria-roledescription="carousel" aria-label={label}>
      <div
        ref={track}
        className={[styles.track, hasMultiple && styles.peeking].filter(Boolean).join(' ')}
        tabIndex={hasMultiple ? 0 : undefined}
        onScroll={updateActiveSlide}
        onKeyDown={event => {
          if (event.target !== event.currentTarget || !hasMultiple) return
          if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault()
            const direction = event.key === 'ArrowRight' ? 1 : -1
            showSlide(Math.max(0, Math.min(bowls.length - 1, activeIndex + direction)))
          }
        }}
      >
        {bowls.map((bowl, index) => (
          <div key={index} className={styles.slide} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${bowls.length}`}>
            {renderCard ? renderCard(bowl, index) : <BowlCard bowl={bowl} />}
          </div>
        ))}
      </div>
      {hasMultiple && (
        <div className={styles.dots} aria-label="Choose a bowl">
          {bowls.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Show bowl ${index + 1}`}
              aria-current={activeIndex === index ? 'true' : undefined}
              onClick={() => showSlide(index)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default BowlCarousel

import { useEffect, useRef, useState } from 'react'
import { animate } from 'framer-motion'
import { useReducedMotionPreference } from '../../hooks/useReducedMotionPreference.js'

export const COUNT_ANIMATION_SECONDS = 0.4

/**
 * Shows a number with one decimal. Counts toward changes unless reduced motion is on.
 * `data-value` always holds the exact target value.
 */
export default function AnimatedNumber({ value, decimals = 1, testId }) {
  const reduceMotion = useReducedMotionPreference()
  const [shown, setShown] = useState(value)
  const previous = useRef(value)

  useEffect(() => {
    if (reduceMotion || previous.current === value) {
      previous.current = value
      setShown(value)
      return undefined
    }
    const controls = animate(previous.current, value, {
      duration: COUNT_ANIMATION_SECONDS,
      onUpdate: setShown,
    })
    previous.current = value
    return () => controls.stop()
  }, [value, reduceMotion])

  return (
    <span data-testid={testId} data-value={value}>
      {(reduceMotion ? value : shown).toFixed(decimals)}
    </span>
  )
}

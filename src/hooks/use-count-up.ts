import { useEffect, useRef, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Animates a number from its previous value to `target` (ease-out), for KPI tiles. */
export function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(0)
  const from = useRef(0)
  const reduced = prefersReducedMotion()

  useEffect(() => {
    if (reduced) return
    const start = performance.now()
    const begin = from.current
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const current = Math.round(begin + (target - begin) * (1 - Math.pow(1 - t, 3)))
      from.current = current
      setValue(current)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, reduced])

  return reduced ? target : value
}

"use client"
// Motuan (墨团) status companion: renders one row of the shared atlas
// (/motuan.webp, manifest v1.1.1) for the state page.tsx resolved from
// real app state. Decorative status only: pointer-events none in CSS,
// no save access, no EXP. Animation pauses when the tab is hidden, when
// the player's motion setting is off, or under prefers-reduced-motion.
import { useEffect, useState, useSyncExternalStore } from "react"
import {
  motuanFrame,
  motuanLabel,
  type MotuanState,
} from "./motuan-logic"

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)")
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

export function MotuanStatus({
  state,
  motion,
  ja,
  className = "",
}: {
  state: MotuanState
  motion: boolean
  ja: boolean
  className?: string
}) {
  const [tick, setTick] = useState(0)
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  )
  const animate = motion && !reduced
  useEffect(() => {
    if (!animate) return
    const id = window.setInterval(() => {
      if (!document.hidden) setTick((t) => t + 1)
    }, 170)
    return () => window.clearInterval(id)
  }, [animate, state])
  const frame = motuanFrame(state, tick, animate)
  return (
    <span
      className={`motuanStatus ${className}`.trim()}
      data-motuan-state={frame.state}
      role="img"
      aria-label={motuanLabel(frame.state, ja)}
      style={{ backgroundPosition: frame.backgroundPosition }}
    />
  )
}

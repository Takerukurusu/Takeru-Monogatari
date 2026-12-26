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
  runDirection,
  wave=false,
}: {
  state: MotuanState
  motion: boolean
  ja: boolean
  className?: string
  runDirection?: "left"|"right"
  wave?: boolean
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
    }, runDirection||wave?130:170)
    return () => window.clearInterval(id)
  }, [animate, state, runDirection,wave])
  const frame = motuanFrame(state, tick, animate)
  const runRow=runDirection==="left"?2:1
  const wavePosition=wave&&animate?`${(tick%4)*100/7}% 30%`:undefined
  const runPosition=runDirection&&animate?`${(tick%8)*100/7}% ${runRow*10}%`:undefined
  return (
    <span
      className={`motuanStatus ${className}`.trim()}
      data-motuan-state={frame.state} data-run-direction={runDirection} data-wave={wave}
      role="img"
      aria-label={motuanLabel(frame.state, ja)}
      style={{ backgroundPosition: wavePosition??runPosition??frame.backgroundPosition }}
    />
  )
}

export function MotuanSleep({motion,ja}:{motion:boolean;ja:boolean}){
 const [tick,Tick]=useState(0)
 const reduced=useSyncExternalStore(subscribeReducedMotion,()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches,()=>false)
 useEffect(()=>{if(!motion||reduced)return;const id=window.setInterval(()=>{if(!document.hidden)Tick(t=>1-t)},1000);return()=>window.clearInterval(id)},[motion,reduced])
 return <span role="img" aria-label={ja?"墨団は睡眠中":"墨团睡觉"} className="motuanSleep" style={{backgroundImage:"url(/companion/motuan-sleep.webp?v=1)",backgroundSize:"200% 100%",backgroundPosition:(motion&&!reduced&&tick?100:0)+"% 0%",backgroundRepeat:"no-repeat"}}/>
}

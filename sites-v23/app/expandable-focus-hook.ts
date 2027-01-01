"use client"
import {useEffect,useRef} from "react"
// Expandable outlook panels replace their summary button with a section
// (and vice versa on close), so move focus explicitly or keyboard and
// screen-reader users lose their place to <body> on every toggle.
// Expanding focuses the labelled section so reading starts at its
// heading; closing restores focus to the summary button. `extra`
// re-runs the focus move when the expanded branch itself swaps
// (garage privacy reveal), and is a no-op while collapsed.
export function useExpandableFocus(open:boolean,extra?:unknown){
 const summaryRef=useRef<HTMLButtonElement|null>(null)
 const sectionRef=useRef<HTMLElement|null>(null)
 const restoreFocus=useRef(false)
 useEffect(()=>{
  if(open)sectionRef.current?.focus()
  else if(restoreFocus.current){restoreFocus.current=false;summaryRef.current?.focus()}
 },[open,extra])
 const markRestore=()=>{restoreFocus.current=true}
 return {summaryRef,sectionRef,markRestore}
}

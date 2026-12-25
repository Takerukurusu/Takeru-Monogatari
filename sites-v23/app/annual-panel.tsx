import type {ComponentProps} from "react"
import {Trends} from "./year"
import {AnnualStory} from "./annual-story"
import {Postcard} from "./visual-postcard"

type Props=ComponentProps<typeof Trends>&Omit<ComponentProps<typeof AnnualStory>,"year"|"done"|"l">&{cardKey:string}
export function AnnualPanel({ja,cardKey,all,baseline,today,blocked,save,...props}:Props){
  return <>
    <AnnualStory key={props.year+"-"+ja} year={props.year} today={today} done={props.done} all={all} baseline={baseline} ja={ja} l={props.l} blocked={blocked} save={save}/>
    <Trends {...props}/>
    <Postcard key={cardKey} year={props.year} events={props.events} done={props.done} ja={ja} l={props.l}/>
  </>
}

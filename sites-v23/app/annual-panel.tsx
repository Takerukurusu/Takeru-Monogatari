import type {ComponentProps} from "react"
import {Trends} from "./year"
import {Postcard} from "./visual-postcard"

type Props=ComponentProps<typeof Trends>&{ja:boolean,cardKey:string}
export function AnnualPanel({ja,cardKey,...props}:Props){
  return <>
    <Trends {...props}/>
    <Postcard key={cardKey} year={props.year} events={props.events} done={props.done} ja={ja} l={props.l}/>
  </>
}

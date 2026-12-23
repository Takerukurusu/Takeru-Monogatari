import type {ComponentProps} from "react"
import {Garage} from "./garage"
import {Instrument} from "./visual-drive"
import {Drive} from "./vehicle"
import type {bike} from "./data"

type Props=ComponentProps<typeof Garage>&{car:ReturnType<typeof bike>,today:string,parts:readonly string[]}
export function GaragePanel({car,today,parts,service,...props}:Props){
  return <Garage {...props} service={<>
    <Instrument car={car} l={props.l}/>
    <Drive all={props.all} entries={car.entries} today={today} l={props.l} parts={parts} baseline={props.baseline}/>
    {service}
  </>}/>
}

import type {ArtCat,CatAction} from "./cat-atlas"
export type CatClock={key:string;tick:number;generation:number}
export function catClockKey(id:ArtCat,action:CatAction,playing:boolean){return id+":"+action+":"+(playing?"play":"still")}
export function resetCatClock(key:string,previous?:CatClock):CatClock{return {key,tick:0,generation:previous?previous.generation+1:0}}
// A stale timer may already have queued an update before cleanup. It cannot
// overwrite the new action's clock or revive a paused frame.
export function advanceCatClock(clock:CatClock,key:string,generation:number):CatClock{
 return clock.key===key&&clock.generation===generation?{...clock,tick:clock.tick+1}:clock
}

import type {Task} from "./data"
export function reconcile(base:Task,local:Task,remote:Task){
 const result={...remote},conflicts:(keyof Task)[]=[]
 const fields=Object.keys(local) as (keyof Task)[]
 for(const k of fields){
 if(local[k]===base[k]||local[k]===remote[k])continue
 if(remote[k]!==base[k])conflicts.push(k)
 else Object.assign(result,{[k]:local[k]})
 }
 return {result,conflicts}
}

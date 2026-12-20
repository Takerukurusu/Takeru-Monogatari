// Stable reverse-log indices: preserve original revision numbering and filter semantics.
export const HISTORY_PAGE_SIZE=30
export const HISTORY_LONG_THRESHOLD=200
export function historyIndices(log:readonly {task:{section:number}}[],filter:number):number[]{
 const indices:number[]=[]
 for(let i=log.length-1;i>=0;i--){
  const s=log[i].task.section
  if(!filter||[false,!s,[7,11,16].includes(s),s===10,[9,14].includes(s)][filter])indices.push(i)
 }
 return indices
}
export function historyPage(indices:readonly number[],page:number,limit:number){
 const paged=indices.length>HISTORY_LONG_THRESHOLD
 const pages=Math.max(1,Math.ceil(indices.length/HISTORY_PAGE_SIZE))
 const current=Math.min(Math.max(0,page),pages-1)
 const start=paged?current*HISTORY_PAGE_SIZE:0
 return {paged,pages,current,start,indices:indices.slice(start,paged?start+HISTORY_PAGE_SIZE:limit)}
}

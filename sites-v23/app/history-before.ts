// Match effective(log.slice(0, end)) without copying or mutating the log.
export function historyBefore<T extends {id:string}>(log:readonly {task:T,snap?:{task:T}[]}[],end:number,id:string):T|undefined {
 for(let i=end-1;i>=0;i--){
  const row=log[i]
  if(row.snap){
   for(let j=row.snap.length-1;j>=0;j--)if(row.snap[j].task.id===id)return row.snap[j].task
   return undefined
  }
  if(row.task.id===id)return row.task
 }
 return undefined
}

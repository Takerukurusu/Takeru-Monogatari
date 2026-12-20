import {historyIndices,historyPage} from '../../sites-v23/app/history-page.ts'
export function history(log,filter=0,page=0){
 const indices=historyIndices(log,filter)
 const result=historyPage(indices,page,30)
 if(!result.paged)result.indices=indices.slice(result.current*30,result.current*30+30)
 return result.indices.map(i=>({revision:i+1,...log[i]}))
}

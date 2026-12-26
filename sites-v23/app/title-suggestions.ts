import Fuse from "fuse.js"
import type {Task} from "./data"
import type {SearchHit} from "./search-logic"

const fold=(s:string)=>s.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))

export function suggest(records:Task[],q:string):SearchHit[]{
 const visible=records.filter(t=>t?.id&&!t.arch&&!t.id.startsWith("linked-")&&![8,10,14].includes(t.section))
 // Only titles enter the transient index. Never index notes, codes or amounts.
 const titles=visible.map(t=>[fold(t.title||""),fold(t.jTitle||"")])
 const fuse=new Fuse(titles.map(names=>({names})),{keys:["names"],ignoreLocation:true,threshold:.34})
 return fuse.search(fold(q),{limit:5}).map(({refIndex})=>({task:visible[refIndex],score:0,field:"suggestion"}))
}

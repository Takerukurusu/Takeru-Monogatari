import {setup,month} from './world.mjs'
import {journal} from './journal.mjs'
import {project} from './domains.mjs'
import {analyze} from './strategy.mjs'
import {scenes} from './story.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
setup()
const book=journal(),months=[]
let previous
for(let i=0;i<36;i++){
 const batch=month(i)
 const {rows}=await book.append(book.read().revision,batch)
 if(i%12===11)await book.checkpoint(book.read().revision)
 const view=project(rows,batch[0].task.date),report=analyze(view)
 months.push({day:view.day,character:view.character,finance:view.finance,report,events:scenes(previous,view,report)})
 previous=view
}
const recovered=await journal().recover(book.archive())
if(JSON.stringify(recovered.rows)!==JSON.stringify(book.read().rows))throw Error('replay mismatch')
const template=readFileSync(new URL('stage.html',import.meta.url),'utf8')
const output=template.replace('/*MONTHS*/[]',()=>JSON.stringify(months).replaceAll('<','\\u003c'))
writeFileSync(process.argv[2]||'expedition-demo.html',output,{flag:'wx'})

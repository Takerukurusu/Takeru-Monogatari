// Synthetic performance benchmark. No production data or network.
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import vm from 'node:vm'
const data=readFileSync('sites-v23/app/data.ts','utf8')
const take=(re,s=data)=>{const m=s.match(re);if(!m)throw Error('pattern missing');return m[0]}
const parts=[
 'const seed=[],blank={section:0,kind:0},tokyo=()=>"2000-01-01"',
 take(/export const weekStart=.+/),
 take(/export function effective\([\s\S]*?\n\}/),
 take(/export function recurring.+/),
 take(/export function restore\([\s\S]*?\n\}/).replace(/let exp=.+/,'let exp=0'),
]
const {restore}=vm.runInNewContext(stripTypeScriptTypes(parts.join('\n').replaceAll('export ',''))+'\n;({restore})',{},{timeout:5000})
for(const n of [10000,50000,100000,200000]){
 const log=Array.from({length:n},(_,i)=>({task:{id:'mock-'+(i%500),section:0,kind:0,status:2,xp:30,arch:false},stamp:'2000-01-01T12:00:00Z',award:i<500?30:0}))
 const t0=performance.now();const r=restore(log);const ms=performance.now()-t0
 const t1=performance.now();restore(log);const ms2=performance.now()-t1
 console.log(n,'events restore ms',ms.toFixed(1),'second',ms2.toFixed(1),'exp',r.exp,'tasks',r.all.length)
}

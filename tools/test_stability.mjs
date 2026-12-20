// Node 24. Only reviewed pure functions execute, with a synthetic seed and zero starting XP.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import vm from 'node:vm'
import {isCurrent,readIssue,mergeRead,coverage,validDays} from '../sites-v23/app/read-state.ts'
const source=p=>readFileSync('sites-v23/app/'+p,'utf8')
const data=source('data.ts')
const take=(re,s=data)=>{const m=s.match(re);assert.ok(m,'review changed source before testing');return m[0]}
const replay=take(/export function restore\([\s\S]*?\n\}/).replace(/let exp=.+/,'let exp=0')
assert.ok(replay.includes('let exp=0'))
const parts=[
 'const seed=[],blank={section:0,kind:0},tokyo=()=>"2000-01-01"',
 take(/export const weekStart=.+/),
 take(/export function effective\([\s\S]*?\n\}/),
 take(/export function recurring.+/),replay,
 take(/export function reconcile[\s\S]*?\n\}/,source('reconcile.ts')),
 'function award(task,settle,paid){'+take(/const award=settle.+/,source('store.ts'))+';return award}'
]
const {restore,reconcile,award}=vm.runInNewContext(stripTypeScriptTypes(parts.join('\n').replaceAll('export ',''))+'\n;({restore,reconcile,award})',{}, {timeout:1000})
const task={id:'mock-0',section:0,kind:0,status:2,xp:30,arch:false}
const row={task,stamp:'2000-01-01T12:00:00Z',award:30}
const base=[row]
assert.equal(award(task,true,new Set()),30)
assert.equal(award(task,false,new Set()),0)
for(const patch of [{arch:true},{status:3},{section:1},{kind:1},{kind:7}]){
 assert.equal(award({...task,...patch},true,new Set()),0)
}
const once=restore(base)
assert.equal(once.exp,30)
assert.equal(award(task,true,once.paid),0)
for(const log of [[row,row],[row,{...row,snap:base},row]]){
 const r=restore(log)
 assert.equal(r.exp,30)
 assert.equal(r.sp,once.sp)
 assert.equal(r.lv,once.lv)
}
assert.equal(restore([row,{...row,snap:[]}]).exp,0)
assert.equal(reconcile(task,{...task,status:1},{...task,status:3}).conflicts[0],'status')
assert.equal(isCurrent(2,2,false,base,base),true)
assert.equal(isCurrent(1,2,false,base,base),false)
assert.equal(isCurrent(2,2,true,base,base),false)
assert.equal(isCurrent(2,2,false,base,[row]),false)
assert.equal(mergeRead(base,1,{after:1,delta:[]}),base)
assert.equal(mergeRead(base,1,{after:1,delta:[row]}).length,2)
assert.equal(mergeRead([],0,base),base)
for(const bad of [{after:2,delta:[]},[row],{after:1,delta:[{}]},{after:1,delta:[{...row,snap:{}}]}]){
 assert.throws(()=>mergeRead(base,1,bad))
}
assert.throws(()=>mergeRead(base,0,[]))
for(const [status,expected] of [[401,'auth'],[403,'auth'],[503,'service'],[0,'network']]){
 assert.equal(readIssue(status,false,false),expected)
}
assert.equal(readIssue(200,true,false),'timeout')
assert.equal(readIssue(200,false,true),'format')
assert.ok(validDays([{day:'2000-01-01',rev:2}]))
assert.ok(!validDays([{day:'2000-01-01',rev:-1}]))
assert.equal(coverage(1,undefined),'empty')
assert.equal(coverage(1,{rev:2}),'ahead')
assert.equal(coverage(2,{rev:2}),'equal')
assert.equal(coverage(3,{rev:2}),'behind')
assert.ok(source('mcp/route.ts').includes('"Cache-Control":"private, no-store"'))
for(const size of [1000,10000,50000]){
 const log=Array.from({length:size},(_,i)=>({...row,task:{...task,id:'mock-'+i%500}}))
 const start=performance.now()
 const result=restore(log)
 assert.equal(result.exp,500*30)
 assert.equal(result.paid.size,500)
 const end=performance.now()
 assert.equal(mergeRead(log,size,{after:size,delta:[]}),log)
 console.log(size,'events, replay ms',Math.round(end-start),'empty delta retained identity')
}
console.log('PASS simulated reads, coverage, conflicts, award rules and replay')

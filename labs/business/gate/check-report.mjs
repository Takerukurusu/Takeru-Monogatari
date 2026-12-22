// Post-check the existing gate's JSON, never execute application or test files here.
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,lstatSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {stripVTControlCharacters} from 'node:util'

const pin = {
  tests: '9d527f11783ad8bcc1501958a90477af0ca08bd29cfbdd64c32628be57b5af9f',
  tools: 'a2f852cd13dba4fb9e40d6b261c9c370911fad1a17f749429b52d74825bb3cc5',
  page: '2223b4aac992ba456720dba7c3b87316f5926dcb8da4d80648b87857e8d6a225'
}
const sum = data=>createHash('sha256').update(data).digest('hex')
function fileHash(path){
  if(!lstatSync(path).isFile())throw Error('regular file required')
  return sum(readFileSync(path))
}
export function inventory(root){
  const dir=resolve(root,'tools')
  const tools=readdirSync(dir).filter(s=>s.endsWith('.mjs')).sort()
  const tests=tools.filter(s=>/^test_.+\.mjs$/.test(s))
  const fingerprint=names=>sum(names.map(s=>s+' '+fileHash(join(dir,s))+'\n').join(''))
  const matched=tests.length===39 && fingerprint(tests)===pin.tests &&
    fingerprint(tools)===pin.tools && fileHash(resolve(root,'sites-v23/app/page.tsx'))===pin.page
  return {dir,tests,matched}
}
export function assess(report,dir,tests){
  const issues=new Set()
  const expected=new Set(tests.map(name=>join(dir,name)))
  const seen=new Set()
  if(!expected.size || expected.size!==tests.length)issues.add('inventory')
  if(!report || report.dir!==dir || !Array.isArray(report.results))return ['format-or-root']
  const {results,summary}=report
  if(!summary || summary.passed!==expected.size || summary.failed!==0 ||
    summary.total!==expected.size || results.length!==expected.size)issues.add('counts')
  for(const result of results){
    if(!result || !expected.has(result.file) || seen.has(result.file)){
      issues.add('unexpected-or-duplicate')
      continue
    }
    seen.add(result.file)
    if(result.ok!==true || result.status!==0 || result.timedOut!==false)issues.add('exit')
    const lines=stripVTControlCharacters(typeof result.tail==='string'?result.tail:'').trim().split(/\r?\n/)
    // Node 24 spec/TAP summaries. Fail closed when a different reporter or stderr
    // displaces counters from the five lines retained by the gate.
    for(const kind of ['fail','cancelled','skipped','todo']){
      const pattern=new RegExp('^(?:ℹ|#) '+kind+' ([0-9]+)$')
      const counts=lines.map(line=>line.match(pattern)).filter(Boolean)
      if(counts.length!==1)issues.add('unverified-tail')
      else if(counts[0][1]!=='0')issues.add(kind)
    }
  }
  if(seen.size!==expected.size)issues.add('incomplete')
  return [...issues].sort()
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [, ,root,mode]=process.argv
    if(!root || !['--inventory','--report'].includes(mode))throw Error('usage')
    const {dir,tests,matched}=inventory(root)
    const out={files:tests.length,inventoryMatch:matched,reportChecked:false}
    if(!matched)process.exitCode=2
    else if(mode==='--report'){
      out.issues=assess(JSON.parse(readFileSync(0,'utf8')),dir,tests)
      out.reportChecked=true
      if(out.issues.length)process.exitCode=1
    }
    console.log(JSON.stringify(out))
  }catch{
    console.error('Use a pinned QA04 copy and local JSON for report mode. Input could not be verified.')
    process.exitCode=2
  }
}

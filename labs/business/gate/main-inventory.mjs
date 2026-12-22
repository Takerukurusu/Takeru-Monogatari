// Read-only adapter for QA09. No candidate scripts are run.
import {assess} from './check-report.mjs'
import {createHash} from 'node:crypto'
import {lstatSync,readdirSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'

function sum(data){return createHash('sha256').update(data).digest('hex')}
function regular(path){
  if(!lstatSync(path).isFile())throw Error('regular file expected')
  return sum(readFileSync(path))
}
try{
  const [root,mode,...args]=process.argv.slice(2)
  if(!root||args.length||!['--inventory','--report'].includes(mode))throw Error('usage')
  const dir=resolve(root,'tools')
  const scripts=readdirSync(dir).filter(x=>x.endsWith('.mjs')).sort()
  const tests=scripts.filter(s=>/^test_.+\.mjs$/.test(s))
  const pin=sum(scripts.map(s=>s+' '+regular(join(dir,s))+'\n').join(''))
  const page=regular(resolve(root,'sites-v23/app/page.tsx'))
  const revisions={
    'a2ee073e054a6cba4aa2f9f05cdec131c5dbe2dc941d2ad301d73d08ef54685c':'12303ae0',
    '9e132532ac3bbe1353b6de73beb707bff5102212ef777a1511f0ba567f5283a9':'d710a73c',
    'ad1a65ddd2d4670381995a5056d86dd862983d916f92292d8a3b93d6016ad6e1':'d661e0c7'
  }
  if(pin!=='df95f1968fff752da7de33e820586699594042c4afc4019d16923b3ec86e80c8'||
    !revisions[page]||scripts.length!==51||tests.length!==36)throw Error('unexpected input')
  const issues=mode==='--report'?assess(JSON.parse(readFileSync(0,'utf8')),dir,tests):null
  console.log(JSON.stringify({matchingInputs:revisions[page],scripts:scripts.length,tests:tests.length,issues}))
  if(issues?.length)process.exitCode=1
}catch{
  console.error('Cannot verify inventory or input. Use a pinned local copy and optional local JSON.')
  process.exitCode=2
}

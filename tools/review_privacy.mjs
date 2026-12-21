// Offline review of the source graph and optional isolated build output.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
const root=resolve('sites-v23'), app=resolve(root,'app')
const visited=new Set(), issues=new Set()
function walk(path){
 if(visited.has(path))return
 visited.add(path)
 if(/(?:^|\/)server-profile\.ts$|\/ja\.ts$/.test(path)){issues.add('private module in client graph');return}
 const text=readFileSync(path,'utf8')
 if(text.includes('/v161s.jpg'))issues.add('private photo reference in client graph')
 for(const [,name] of text.matchAll(/^import\s+(?!type\b)[^\n]*?["'](\.[^"']+)["']/gm)){
  for(const ext of ['','.ts','.tsx']){
   const file=resolve(dirname(path),name+ext)
   if(existsSync(file)&&/\.(ts|tsx|css)$/.test(file)){walk(file);break}
  }
 }
}
walk(resolve(app,'page.tsx'))
if(existsSync(resolve(root,'public/v161s.jpg')))issues.add('photo at public path')
const data=readFileSync(resolve(app,'data.ts'),'utf8')
if(/const rows:\[|const extra:\[|const start=\[/.test(data))issues.add('embedded seed or opening balance')
const client=resolve(root,'dist/client')
if(existsSync(client)){
 for(const entry of readdirSync(client,{recursive:true,withFileTypes:true})){
  if(!entry.isFile())continue
  const file=resolve(entry.parentPath,entry.name)
  if(entry.name==='v161s.jpg'||entry.name.endsWith('.map'))issues.add('photo filename or source map in output')
  if(/\.(js|html|json|css)$/.test(file)&&/v161s\.jpg|data:image\/jpeg;base64,/.test(readFileSync(file,'utf8')))issues.add('review image references in client output')
 }
}else console.log('Build output unavailable. Source checks only.')
for(const issue of issues)console.error('REVIEW:',issue)
if(issues.size)process.exitCode=2
else console.log('PASS known markers only. Manually review other constants and compiled assets.')

const page=readFileSync(resolve(app,'page.tsx'),'utf8')
const requests=page.match(/const r=await fetch\((?:after\?|"\/api")[^\n]*\n[^\n]*/g)??[]
if(requests.length<4||requests.some(line=>!line.includes('if(r.status===401||r.status===403){onDenied();return}'))||!page.includes('const deny=useCallback(()=>setState("denied"),[])')||!page.includes('onDenied={deny}')){
 console.error('Review denied access handling on the main screen')
 process.exitCode=1
}

const vault=readFileSync(resolve(app,'vault.tsx'),'utf8')
if(!vault.includes('if(r.status===401||r.status===403){if(live)onDenied();return}')||!vault.includes('if(r.status===401||r.status===403){onDenied();return}')){console.error('Review denied access handling in vault');process.exitCode=1}

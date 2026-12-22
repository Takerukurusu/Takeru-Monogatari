"""Reuse pinned QA06/17/20/21 behavior fixtures against follow-up trees."""
from hashlib import sha256
from pathlib import Path
import os
import subprocess
import sys

here = Path(__file__).resolve().parent
if len(sys.argv) != 3 or sys.argv[2] not in ('strict', 'replay'):
    sys.exit('recheck-followup.py DETACHED_APP strict|replay')
root = Path(sys.argv[1]).resolve(strict=True)


def checked(path, fingerprint):
    data = path.read_bytes()
    if sha256(data).hexdigest() != fingerprint:
        sys.exit('Fixture drift')
    return data.decode()


base = checked(here.parent / 'reader-lifecycle.mjs',
               'df09212ad638ba198ea896c584f400c03cffe245212b3d134444fa4dfdc9bd65')
qa17 = checked(here / 'removal.inc',
               '94050774c3fe01af651cd2628216f64cf5020f17d64a221a2b6bbe919a090de8')
prefix, found, tail = base.partition("test('complete install")
if not found:
    sys.exit('Missing fixture boundary')


def swap(a, b):
    global prefix
    if prefix.count(a) != 1:
        sys.exit('Fixture shape mismatch')
    prefix = prefix.replace(a, b)


a, b = prefix.index('const vault=pinned('), prefix.index('assert.match(html,')
swap(prefix[a:b], """const vault=pinned('app/vault.tsx',['e3fd2eb65757a7276006742957f5531c183c8ce7fe286e9b94593ccb1c5eb0b0','89ababc285d65c844de836b5bec70709cc0ffa6f6cc7fa971e3821b34dd2d28c'])
const worker=pinned('public/mou-sw.js','a499eaafd773b49d03bf9ecca80466d09bc04faa74f38dbfd3dac0587182101d')
const reader=pinned('public/reader.js',['9262a0c3307f780a23c6b9379f08faf325d7c48ef56b887ed5d7628bd882c574','dbc7d1fc9de047795e47529f28abf3b1c149e7a2356420155eee4fb802b49c5d'])
const currentGuard=createHash('sha256').update(reader).digest('hex')==='dbc7d1fc9de047795e47529f28abf3b1c149e7a2356420155eee4fb802b49c5d'
const html=pinned('public/reader.html','c890117462af17388720bb36ea0558d2e8d99fb812be41b48d1f43c7e269698c')
""")
swap("vault.indexOf('async function offline()')", "vault.indexOf('function offline()')")
# Strip the type annotation only. Execute the pinned actual writer and click callback.
swap("vault.slice(start,end)", "vault.slice(start,end).replace('offlineOnce(g:number,sg:string|null)','offlineOnce(g,sg)')")
# Keep the snapshot and generation marker as independent keys in one logical storage.
swap("const localStorage={", """const metadata=new Map(),bucket=k=>k.endsWith('-gen')?metadata:local
  const localStorage={""")
swap("return local.get(k)??null", "return bucket(k).get(k)??null")
swap("local.set(k,v)", "bucket(k).set(k,v)")
swap("local.delete(k)", "bucket(k).delete(k)")
swap("state.save=async(controlled=true)", """const refs=new Map()
  const ref=id=>{
    if(!refs.has(id))refs.set(id,{gen:{current:0},chain:{current:Promise.resolve()}})
    return refs.get(id)
  }
  const listenerStart=vault.indexOf('const on=(e:StorageEvent)=>')
  const listenerEnd=vault.indexOf(';window.addEventListener("storage",on)',listenerStart)
  assert.ok(listenerStart>0 && listenerEnd>listenerStart)
  const listener=vault.slice(listenerStart+'const on='.length,listenerEnd).replace('e:StorageEvent','e')
  state.signal=(event,source)=>{
    for(const [id,context] of refs)if(id!==source)
      run(key+';\\n('+listener+')(event)',{...context,event,Z:()=>{}})
  }
  state.pauseNext=()=>{
    const original=caches.match
    const entered=Promise.withResolvers(), release=Promise.withResolvers()
    caches.match=async k=>{
      caches.match=original
      const response=await original(k)
      entered.resolve()
      await release.promise
      return response
    }
    return {entered:entered.promise,resume:release.resolve}
  }
  state.remove=(id=0)=>{
    let cleared=false
    run(key+';\\n('+removeAction+')()', {localStorage,...ref(id),Z:v=>{cleared=v===''}})
    assert.ok(cleared)
    assert.equal(local.size,0)
  }
  state.save=async(controlled=true,revision=2,id=0)""")
swap("crypto:webcrypto,TextEncoder,localStorage,caches,", "crypto:webcrypto,TextEncoder,localStorage,caches,...ref(id),")
swap("rev:2,ja:false", "rev:revision,ja:false")
swap("state.open=()=>", "state.open=(controlled=false)=>")
swap("run(reader,{document,",  """const window={addEventListener:(k,f)=>events[k]=f}
    const pending=[]
    const subtle=controlled?{
      importKey:(...args)=>webcrypto.subtle.importKey(...args),
      deriveKey:(...args)=>webcrypto.subtle.deriveKey(...args),
      decrypt(...args){
        const gate=Promise.withResolvers()
        const result=webcrypto.subtle.decrypt(...args).then(v=>({v}),e=>({e}))
        pending.push(gate)
        return gate.promise.then(async()=>{const r=await result;if(r.e)throw r.e;return r.v})
      }
    }:webcrypto.subtle
    run(reader,{window,document,""")
swap("localStorage,crypto:webcrypto,TextEncoder,TextDecoder", "localStorage,crypto:{subtle},TextEncoder,TextDecoder")
swap("unlock(){input.value=state.pass;", "pending,unlock(pass=state.pass){input.value=pass;")
swap("form,input,output,", """form,input,output,
      notify(event){events.storage?.({...event,storageArea:localStorage})},""")
# QA17 assertions stay strict in both modes. The second writer has a separate ref/chain.
qa17 = qa17.replace("const replay = mode === 'replay'", "const replay = false")
# Extract the exact removal click action without copying application code.
a,b=qa17.index('const actions ='),qa17.index('async function seeded()')
qa17=qa17[:a]+"""const button=vault.indexOf('<button onClick={()=>{gen.current++;')
assert.ok(button>0)
const startAction=vault.indexOf('onClick={',button)+'onClick={'.length
const endAction=vault.indexOf('}>{l(',startAction)
assert.ok(endAction>startAction)
const removeAction=vault.slice(startAction,endAction)
"""+qa17[b:]
qa17 = qa17.replace("d.save(true,4)", "d.save(true,4,1)")
qa17 = qa17.replace("d.remove()\n  t?.notify(", """d.remove()
  d.signal({key,oldValue,newValue:null},0)
  t?.notify(""")
prior=checked(here / 'candidate-races.inc','c8127e39a8e0383b41a589c50c8fcdb32997e51ae971e926dc81127198f15693')
prior=prior.replace("const known=mode==='replay'","const known=false")
source = prefix + qa17 + prior + (here / 'followup-races.inc').read_text(encoding='utf8')
allow = []
for name in ('app/vault.tsx', 'public/reader.js', 'public/reader.html', 'public/mou-sw.js'):
    path = root / name
    if path.resolve(strict=True) != path or not path.is_file():
        sys.exit('Expected regular fixture files')
    allow.append('--allow-fs-read=' + str(path))
sys.exit(subprocess.run(['node','--permission',*allow,'--input-type=module','-',
                         str(root),sys.argv[2]],input=source,text=True,
                        env={'PATH':os.environ['PATH']},timeout=60).returncode)

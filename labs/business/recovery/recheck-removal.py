"""Run pinned QA06/QA17 behavioral cases against the Sunday candidate."""
from hashlib import sha256
from pathlib import Path
import os
import subprocess
import sys

here = Path(__file__).resolve().parent
if len(sys.argv) != 3 or sys.argv[2] not in ('strict', 'replay'):
    sys.exit('recheck-removal.py DETACHED_APP strict|replay')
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
swap(prefix[a:b], """const vault=pinned('app/vault.tsx','41edbb4c24641470342c781ad0e799ce348babb430dc3eff14c070ad549abd94')
const worker=pinned('public/mou-sw.js','a499eaafd773b49d03bf9ecca80466d09bc04faa74f38dbfd3dac0587182101d')
const reader=pinned('public/reader.js','d77e0605f9811ab32b77225cbacf38e192c5e9ab6695154538f80e6a948d98f7')
const html=pinned('public/reader.html','c890117462af17388720bb36ea0558d2e8d99fb812be41b48d1f43c7e269698c')
""")
swap("vault.indexOf('async function offline()')", "vault.indexOf('function offline()')")
# Strip the type annotation only. Execute the pinned actual writer and click callback.
swap("vault.slice(start,end)", "vault.slice(start,end).replace('offlineOnce(g:number)','offlineOnce(g)')")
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
swap("run(reader,{document,", """const window={addEventListener:(k,f)=>events[k]=f}
    run(reader,{window,document,""")
swap("form,input,output,", """form,input,output,
      notify(event){events.storage?.({...event,storageArea:localStorage})},""")
# QA17 assertions stay strict in both modes. The second writer has a separate ref/chain.
qa17 = qa17.replace("const replay = mode === 'replay'", "const replay = false")
qa17 = qa17.replace(r'\{localStorage\.removeItem',r'\{gen\.current\+\+;localStorage\.removeItem')
qa17 = qa17.replace("d.save(true,4)", "d.save(true,4,1)")
qa17 = qa17.replace("d.remove()\n  t?.notify(", """d.remove()
  d.signal({key,oldValue,newValue:null},0)
  t?.notify(""")
source = prefix + qa17 + (here / 'candidate-races.inc').read_text(encoding='utf8')
allow = []
for name in ('app/vault.tsx', 'public/reader.js', 'public/reader.html', 'public/mou-sw.js'):
    path = root / name
    if path.resolve(strict=True) != path or not path.is_file():
        sys.exit('Expected regular fixture files')
    allow.append('--allow-fs-read=' + str(path))
sys.exit(subprocess.run(['node','--permission',*allow,'--input-type=module','-',
                         str(root),sys.argv[2]],input=source,text=True,
                        env={'PATH':os.environ['PATH']},timeout=60).returncode)

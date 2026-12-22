"""Run only the QA17 scenarios with a pinned QA06 fixture in memory (Node 24)."""
from hashlib import sha256
from pathlib import Path
import os
import subprocess
import sys

here = Path(__file__).resolve().parent
if len(sys.argv) != 3 or sys.argv[2] not in ('strict', 'replay'):
    sys.exit('Usage: removal.py DETACHED_APP replay|strict')
root = Path(sys.argv[1]).resolve(strict=True)
base = (here.parent / 'reader-lifecycle.mjs').read_bytes()
if sha256(base).hexdigest() != 'df09212ad638ba198ea896c584f400c03cffe245212b3d134444fa4dfdc9bd65':
    sys.exit('QA06 drift')
prefix, boundary, _ = base.decode().partition("test('complete install")
if not boundary:
    sys.exit('Missing fixture boundary')


def replace_once(old, new):
    global prefix
    if prefix.count(old) != 1:
        sys.exit('Fixture mismatch')
    prefix = prefix.replace(old, new)


# Replace the old vault allowlist, keeping all other source pins.
start = prefix.index("const vault=pinned(")
end = prefix.index("const worker=", start)
replace_once(prefix[start:end], """const vault=pinned('app/vault.tsx',[
  'e8c885e1d7a5a6b0c780502c6aba3982491ae1021466ea341b7ce758116c1c5c',
  '3cc107944e88a9d65b8f5ed4598574cba379d7949c427d705a97f2beee44f3e5'])
""")
# No edits to application code. Delay a single mock cache response on demand.
replace_once('state.save=async(controlled=true)', '''state.pauseNext=()=>{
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
  state.remove=()=>{
    let cleared=false
    run(key+';\\n('+removeAction+')()', {localStorage,Z:v=>{cleared=v===''}})
    assert.ok(cleared)
    assert.equal(local.size,0)
  }
  state.save=async(controlled=true,revision=2)''')
replace_once('rev:2,ja:false', 'rev:revision,ja:false')
replace_once('run(reader,{document,', '''const window={addEventListener:(k,f)=>events[k]=f}
    run(reader,{window,document,''')
replace_once('form,input,output,', '''form,input,output,
      notify(event){events.storage?.({...event,storageArea:localStorage})},''')
source = prefix + (here / 'removal.inc').read_text(encoding='utf8')
allow = []
for name in ('app/vault.tsx', 'public/reader.js', 'public/reader.html', 'public/mou-sw.js'):
    path = root / name
    if path.resolve(strict=True) != path or not path.is_file():
        sys.exit('Expected regular fixture files')
    allow.append('--allow-fs-read=' + str(path))
result = subprocess.run(['node', '--permission', *allow, '--input-type=module', '-',
                         str(root), sys.argv[2]], input=source, text=True,
                        env={'PATH': os.environ['PATH']}, timeout=45)
sys.exit(result.returncode)

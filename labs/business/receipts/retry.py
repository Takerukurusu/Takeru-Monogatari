"""Build a synthetic QA19 suite from the pinned QA13 harness, in memory."""
from hashlib import sha256
from pathlib import Path
from subprocess import run
import os
import sys

here = Path(__file__).resolve().parent
if len(sys.argv) != 4:
    sys.exit('retry.py OLD_APP CURRENT_APP PLAYWRIGHT_CORE')
old, current, pw = [Path(s).resolve(strict=True) for s in sys.argv[1:]]
raw = (here / 'import-undo.mjs').read_bytes()
if sha256(raw).hexdigest() != '30060d1aaa9f755e98812545c7dde500a698b871e27803a916af74b1dbe879fa':
    sys.exit('QA13 fixture drift')
src, boundary, _ = raw.decode().partition('async function cycle(')
if not boundary:
    sys.exit('QA13 boundary missing')


def swap(before, after):
    global src
    if src.count(before) != 1:
        sys.exit('Unexpected fixture shape')
    src = src.replace(before, after)


# Pin producer and consumer separately. Do not edit the input functions.
swap('e8c885e1d7a5a6b0c780502c6aba3982491ae1021466ea341b7ce758116c1c5c',
     '3cc107944e88a9d65b8f5ed4598574cba379d7949c427d705a97f2beee44f3e5')
swap("const portable=pinned(dir,", "const legacy=pinned(oldDir,")
swap("assert.equal(pinned(oldDir,'portable.ts','95184a7efd361405e0ffe5db7a552072525bd8679660ecf2239bb39e2648568b'),portable)",
     "const portable=pinned(dir,'portable.ts','a910675fcbfe321feca2ad562731c3772cf38fefcc401369f0a420a95d2a9ac6')")
swap("part(portable,'const photoIds=')", "part(receiver?portable:legacy,'const photoIds=')")
# Simulate unique revision enforcement in the in-memory insert double.
swap('assert.equal(row.rev,journal.length+1)',
     'if(row.rev<=journal.length)return []\n      assert.equal(row.rev,journal.length+1)')
swap('return {api,ctx,state,owner,read,gain}',
     'return {api,ctx,state,owner,read,gain,count:()=>objects.size}')
paths = [old / 'data.ts', old / 'portable.ts', pw,
         Path('/proc/sys/fs/binfmt_misc/WSLInterop'), Path('/run/WSL')]
for name in ['store.ts','data.ts','portable.ts','vault.tsx']:
    paths.append(current / name)
src += (here / 'retry.inc').read_text(encoding='utf-8')
env = dict(PATH=os.environ['PATH'], NODE_PATH=str(pw.parent), TZ=os.environ.get('TZ','Asia/Tokyo'))
args = ['node','--permission', *['--allow-fs-read='+str(p) for p in paths],
        '--input-type=module','-',str(old),str(current),'playwright']
sys.exit(run(args, input=src, text=True, env=env, timeout=150).returncode)

"""Build and verify a corrected #70 overlay without mutating either checkout."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import os
import shutil
import subprocess
import sys
from hashlib import sha256
from prepare import PAGE, prepare

HERE=Path(__file__).resolve().parent
ASSEMBLER="6cc513bbe84e6b5f29b7cbd8435248bf726a3adeddab4c39523d6012299763e1"
MANIFEST="833d6825b556afb72875dab48281c447762d5e98100b7f9595e1abb1c2265d2a"
AFTER="9295a5ad696fdb0e93a1c77838fa42b3fb64ec9d25bd2c8b3307d2956de411ef"

def digest(path):
    return sha256(path.read_bytes()).hexdigest()

def require(ok,message):
    if not ok:
        raise ValueError(message)

def run(cmd,env,count,cwd=None):
    result=subprocess.run(cmd,env=env,cwd=cwd,capture_output=True,text=True)
    summary=result.stdout.splitlines()
    if result.returncode or f'ℹ pass {count}' not in summary or 'ℹ fail 0' not in summary:
        print(result.stderr[:600])
        print('\n'.join(x[:150] for x in summary if '✖' in x))
        raise RuntimeError('Test failure or count mismatch')
    print('PASS',count,flush=True)

def verify(base,output=None):
    base=base.resolve()
    if output:
        output=output.resolve()
        for root in [base,HERE.parents[1]]:
            require(output!=root and root not in output.parents and not output.exists(),
                    "Use a fresh destination outside both checkouts")
    assembler=base/'packages/v61-next/assemble.py'
    require(digest(assembler)==ASSEMBLER,"Wrong #70 assembler")
    env={'PATH':os.environ['PATH'],'TZ':'Asia/Tokyo','LANG':'C.UTF-8','NO_COLOR':'1'}
    with TemporaryDirectory() as name:
        temp=Path(name)
        old=temp/'control'
        subprocess.run([sys.executable,'-B',str(assembler),str(base),str(old)],env=env,check=True)
        require(digest(old/'manifest.json')==MANIFEST,"Unexpected #70 source overlay")
        fix=temp/'fix'
        require(prepare(old,fix)==AFTER,"Unexpected page output")
        try:
            prepare(fix,temp/'repeat')
        except ValueError:
            pass
        else:
            raise ValueError("Repeated application accepted")
        for label,root,count in [('original reproduction',old,1),('corrected',fix,21)]:
            print(label,flush=True)
            cmd=['node','--permission',*[f'--allow-fs-read={p}' for p in
                 (HERE,old,fix,base/'sites-v23/app')],str(HERE/'check.mjs')]
            run(cmd,dict(env,BASE=str(base),OVERLAY=str(old),PAGE_ROOT=str(root),
                         CONTROL='1' if root==old else '0'),count)
        assembled=temp/'assembled'
        shutil.copytree(old,assembled)
        shutil.copyfile(fix/PAGE,assembled/PAGE)
        manifest=json.loads((old/'manifest.json').read_text())
        manifest['files'][str(PAGE)]=AFTER
        manifest['saveCheck']=71
        for path,h in manifest['files'].items():
            require(digest(assembled/path)==h,"File mismatch: "+path)
        (assembled/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
        work=temp/'suite'
        for path in (Path("tools"),PAGE.parent):
            (work/path).mkdir(parents=True)
            for source in [base,assembled]:
                for p in (source/path).iterdir():
                    if p.is_file() and not p.is_symlink() and p.suffix in ('.ts','.tsx','.css','.mjs'):
                        shutil.copyfile(p,work/path/p.name)
        suite=sorted(str(p.relative_to(work)) for p in (work/'tools').glob('test*.mjs'))
        print('integrated #70 regression',flush=True)
        run(['node','--import','./tools/ts-resolve-hook.mjs','--test',*suite],env,126,work)
        print('manifest',digest(assembled/'manifest.json'),flush=True)
        if output:
            shutil.copytree(assembled,output)

if __name__=='__main__':
    if len(sys.argv) not in (2,3):
        raise SystemExit("verify.py PATH_TO_70 [NEW_EXTERNAL_OUTPUT]")
    verify(Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)==3 else None)

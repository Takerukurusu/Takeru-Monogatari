"""Recreate all required inputs from one checkout. Never edit or deploy the checkout."""
from pathlib import Path
from tempfile import TemporaryDirectory
import sys, os, shutil, subprocess, json, argparse
from compact import HERE, APP, digest, compact, once

BASE=HERE.parents[1]
INPUT=HERE/'inputs'
GUARD=INPUT/'v61-save-check'
VISUAL=INPUT/'v61-visual'
ENV={'TZ':'Asia/Tokyo','NO_COLOR':'1','PATH':os.environ['PATH'],'LANG':'C.UTF-8'}

def require(ok,msg):
    if not ok:
        raise ValueError(msg)

def suite(cmd,folder,n,**extra):
    r=subprocess.run(cmd,cwd=folder,env=dict(ENV,**extra),text=True,capture_output=True)
    lines=r.stdout.splitlines()
    if r.returncode or f'ℹ pass {n}' not in lines or 'ℹ fail 0' not in lines:
        print(r.stderr[:500])
        print('\n'.join(s[:160] for s in lines if '✖' in s))
        raise RuntimeError('Test count mismatch or failure')
    print('PASS',n,flush=True)

def source(src,out):
    for folder in [APP,Path('tools')]:
        (out/folder).mkdir(exist_ok=True,parents=True)
        for p in (src/folder).iterdir():
            if p.is_file() and not p.is_symlink() and p.suffix in ('.ts','.tsx','.mjs','.mts','.css'):
                shutil.copyfile(p,out/folder/p.name)

def run(out=None,bench=False,render=False):
    if out:
        out=out.resolve()
        require(not out.exists() and BASE not in out.parents,'Choose a new external directory')
    pins=json.loads((HERE/'inputs.json').read_text())
    for name,h in pins.items():
        p=INPUT/name
        require(p.is_file() and not p.is_symlink() and digest(p)==h,'Unexpected input '+name)
    with TemporaryDirectory() as tmp:
        root=Path(tmp)
        base=root/'base'
        source(BASE,base)
        (base/APP/"api").mkdir()
        shutil.copyfile(BASE/APP/"api/route.ts",base/APP/"api/route.ts")
        for part in ('v61-next','v61-save-check'):
            target=base/'packages'/part
            target.mkdir(parents=True)
            for name in pins:
                if name.startswith(part+'/'):
                    shutil.copyfile(INPUT/name,target/Path(name).name)
        fixed=root/'guarded'
        previous=root/'visual'
        final=root/'compact'
        subprocess.run([sys.executable,'-B',str(GUARD/'verify.py'),str(base),str(fixed)],env=ENV,check=True)
        subprocess.run([sys.executable,'-B',str(VISUAL/'build.py'),str(base),str(fixed),str(previous)],env=ENV,check=True)
        shutil.copytree(previous,final)
        compact(final)
        print('Final compact candidate:',flush=True)
        work=root/'tests'
        source(base,work)
        source(final,work)
        tests=sorted(str(p.relative_to(work)) for p in (work/'tools').glob('test*.mjs'))
        suite(['node','--import','./tools/ts-resolve-hook.mjs','--test',*tests],work,126)
        suite(['node',str(VISUAL/'test_visual.mjs')],work,17,OUTPUT=str(final))
        suite(['node',str(HERE/'schedule.mjs')],work,10,OUTPUT=str(final))
        # Adapt only the expected page digest of the earlier race harness.
        page=APP/'page.tsx'
        for first,last in [('async function reverseLatest(','const [wide,Wide]'),('const uncertain=err===','const money=')]:
            def handler(folder):
                s=(folder/page).read_text()
                return s[s.index(first):s.index(last)]
            require(handler(final)==handler(fixed),'#71 guard changed')
        fixture=once((GUARD/'fixture.mjs').read_text(),digest(fixed/page),digest(final/page))
        core=APP/'next-core.ts'
        def batch_code(folder):
            return (folder/core).read_text().split('export type Operation =',1)[1]
        require(batch_code(fixed)==batch_code(final),'Batch handler changed')
        fixture=once(fixture,digest(fixed/core),digest(final/core))
        (root/'fixture.mjs').write_text(fixture)
        shutil.copyfile(GUARD/'check.mjs',root/'check.mjs')
        suite(['node','--permission',f'--allow-fs-read={root}','check.mjs'],root,21,
              BASE=str(base),OVERLAY=str(final),PAGE_ROOT=str(final),CONTROL='0')
        if bench:
            subprocess.run(['node',str(HERE/'bench.mjs'),str(previous),str(final)],env=ENV,check=True)
        if render:
            old=(INPUT/'v61-next/render-check.cjs').read_text()
            checks=(HERE/'interaction.txt').read_text()
            updated=once(old,'  const brief=render("brief",{open:item=>calls.push(item)})',checks)
            (root/'ui.cjs').write_text(updated)
            for script in [root/'ui.cjs',VISUAL/'render.cjs']:
                subprocess.run(['node',str(script),str(final)],env=dict(ENV,NODE_PATH=os.environ.get('NODE_PATH','')),check=True)
        manifest=final/'manifest.json'
        for name,h in json.loads(manifest.read_text())['files'].items():
            require(digest(final/name)==h,'Output mismatch')
        print('PASS 174/174. Manifest SHA-256',digest(manifest))
        if out:
            shutil.copytree(final,out)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',nargs='?',type=Path)
    cli.add_argument('--bench',action='store_true')
    cli.add_argument('--render',action='store_true')
    args=cli.parse_args()
    run(args.out,args.bench,args.render)

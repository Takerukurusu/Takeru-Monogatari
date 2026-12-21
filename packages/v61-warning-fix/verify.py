"""Test the #74 warning correction on a freshly regenerated, unbound source checkout."""
from pathlib import Path
from hashlib import sha256
import os,sys,json,subprocess,shutil,tempfile
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
APP=Path('sites-v23/app')
def digest(p):return sha256(p.read_bytes()).hexdigest()
def run(cmd,cwd,env=None,expected=None):
    r=subprocess.run(cmd,cwd=cwd,env=env,text=True,capture_output=True)
    if r.returncode or (expected is not None and (f'ℹ pass {expected}' not in r.stdout or 'ℹ fail 0' not in r.stdout)):
        print(r.stdout[-6000:]);print(r.stderr[-3000:]);raise RuntimeError('Verification failed')
    if expected is not None:print('PASS',expected,flush=True)
    else:print(r.stdout[-3000:],flush=True)
def assemble(checkout,output):
    if output.exists() or checkout==output or checkout in output.parents:raise ValueError('Fresh external destination required')
    env=dict(os.environ,TZ='Asia/Tokyo',NO_COLOR='1')
    run([sys.executable,'-B',str(checkout/'packages/v61-lint-fix/verify.py'),str(output)],checkout,env)
    pins=json.loads((HERE/'pins.json').read_text())
    for name,pair in pins.items():assert digest(output/name)==pair[0],name
    run(['git','apply','--check',str(HERE/'fix.patch')],output,env)
    run(['git','apply',str(HERE/'fix.patch')],output,env)
    for name,pair in pins.items():assert digest(output/name)==pair[1],name
    test(output,checkout,env)
def test(output,checkout,env):
    suite=checkout/'packages/v61-load/input'; guard=suite/'inputs/v61-save-check'; visual=suite/'inputs/v61-visual'
    tests=sorted(str(p.relative_to(output)) for p in (output/'tools').glob('test*.mjs'))
    run(['node','--import','./tools/ts-resolve-hook.mjs','--test',*tests],output,env,126)
    for p,n in [(visual/'test_visual.mjs',17),(suite/'schedule.mjs',10)]:
        run(['node',str(p)],output,dict(env,OUTPUT=str(output)),n)
    with tempfile.TemporaryDirectory() as tmp:
        root=Path(tmp);f=(guard/'fixture.mjs').read_text()
        for old,new in [('7096afbb188508298e0a74bb575a4b9d812cd68a98d955417db711169b193c9f',digest(output/APP/'api/route.ts')),('9295a5ad696fdb0e93a1c77838fa42b3fb64ec9d25bd2c8b3307d2956de411ef',digest(output/APP/'page.tsx')),('7d26c934efb6befeb23b5a069fed6f3debb8fc24426832ba5b0b741ec8e332f2',digest(output/APP/'next-core.ts'))]:
            assert f.count(old)==1;f=f.replace(old,new)
        (root/'fixture.mjs').write_text(f);shutil.copyfile(guard/'check.mjs',root/'check.mjs')
        run(['node','--permission',f'--allow-fs-read={root}',f'--allow-fs-read={output/APP}',str(root/'check.mjs')],root,dict(env,BASE=str(output),OVERLAY=str(output),PAGE_ROOT=str(output),CONTROL='0'),21)
        old=(suite/'inputs/v61-next/render-check.cjs').read_text();needle='  const brief=render("brief",{open:item=>calls.push(item)})';assert old.count(needle)==1
        (root/'ui.cjs').write_text(old.replace(needle,(suite/'interaction.txt').read_text()))
        # The old visual mock expects native img nodes. Model Next's unoptimized Image as img;
        # do not modify any assertion. Real vinext Image SSR is tested separately after deps are present.
        visual_code=(visual/'render.cjs').read_text()
        anchor='const load=id=>{'
        assert visual_code.count(anchor)==1
        (root/'visual.cjs').write_text(visual_code.replace(anchor,anchor+'\n if(id==="next/image")return {__esModule:true,default:"img"}'))
        for script in [root/'ui.cjs',root/'visual.cjs']:
            run(['node',str(script),str(output)],output,env)
    run(['node',str(checkout/'packages/v61-load/test-load.cjs'),str(output/APP)],output,env)
    run(['node',str(checkout/'packages/v61-lint-fix/focused.cjs'),str(output/APP)],output,env)
    run(['node',str(HERE/'focused.cjs'),str(output/APP)],output,env)
    print('PASS 174/174 on warning-fixed output, plus mock UI and focused tests',flush=True)
if __name__=='__main__':
    if len(sys.argv)!=2:raise SystemExit('verify.py NEW_EXTERNAL_OUTPUT')
    assemble(ROOT,Path(sys.argv[1]).resolve())

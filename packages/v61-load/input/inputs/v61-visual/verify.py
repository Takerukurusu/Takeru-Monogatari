"""Offline: #72 checkout (script), #70 checkout (base), #71 checkout (guard)."""
import os, sys, subprocess, json, shutil
from pathlib import Path
from tempfile import TemporaryDirectory
from build import build, APP, FEATURES, HERE, digest

def require(ok,msg):
    if not ok:
        raise ValueError(msg)

def verify(base,guard,output):
    base,guard=base.resolve(),guard.resolve()
    if output:
        output=output.resolve()
        require(not output.exists() and not any(root in output.parents for root in (base,guard,HERE.parents[1])),"Use a fresh external directory")
    suite=guard/"packages/v61-save-check"
    for file,pin in {
        'verify.py':'1f4c2df972f6dc59249850b1bb3fe241da7f55fa7223b164e7ec4c40cb82348f',
        'prepare.py':'39c180461629b6646da4df69220b1aaec2f925b45ddc8a011bff0caa1ab4ccfb',
        'fixture.mjs':'31dc520519bdbc791cb88e2fdff4276561284a6434f0e97c2690679cd280d910',
        'check.mjs':'1be89a014032542b406a317d9ad856a44a2d9f84d6980d514c27ce90dfe1a087'
    }.items():
        require(digest((suite/file).read_bytes())==pin,"Check #71 revision: "+file)
    env={"TZ":"Asia/Tokyo","NO_COLOR":"1","PATH":os.environ["PATH"],"LANG":"C.UTF-8"}
    def run(cmd,n,work,**extra):
        result=subprocess.run(cmd,cwd=work,env=dict(env,**extra),capture_output=True,text=True)
        lines=result.stdout.splitlines()
        if result.returncode or f"ℹ pass {n}" not in lines or "ℹ fail 0" not in lines:
            print(result.stderr[:600])
            print("\n".join(x[:130] for x in lines if '✖' in x))
            raise RuntimeError("Unexpected test results")
        print("PASS",n,flush=True)
    with TemporaryDirectory() as tmp:
        root=Path(tmp)
        prior=root/'guarded'
        subprocess.run([sys.executable,"-B",str(suite/"verify.py"),str(base),str(prior)],env=env,check=True)
        markers=dict(sky="SkyLight",cabinet="UnlockNotice",growth="GrowthTrace",drive="Instrument",
                     timeline="vArchive",theme="Palette",map="JapanTiles",week="WeekQuest",
                     fx="RewardPixels",card="Postcard")
        def check(name,flags):
            dst=root/name
            manifest=build(base,prior,dst,flags)
            text=""
            for f,h in manifest["files"].items():
                require(digest((dst/f).read_bytes())==h,"Manifest mismatch: "+f)
                if Path(f).name in ["page.tsx","widgets.tsx","collection.tsx"]:
                    text+=(dst/f).read_text()
            for key,marker in markers.items():
                require((marker in text)==(key in flags),name+" "+marker)
            return manifest
        for k in FEATURES:
            check(k,[k])
            check('without-'+k,[f for f in FEATURES if f!=k])
        full=check('full',FEATURES)
        require(full==check('again',FEATURES[::-1]),"Order affected result")
        print("PASS 10 singles + 10 omissions + deterministic output",flush=True)
        candidate=root/"full"
        work=root/"run"
        for path in [APP,Path("tools")]:
            (work/path).mkdir(parents=True)
            for src in [base,candidate]:
                for p in (src/path).iterdir():
                    if p.is_file() and not p.is_symlink() and p.suffix in ('.ts','.tsx','.css','.mjs','.mts'):
                        shutil.copyfile(p,work/path/p.name)
        tests=sorted(str(p.relative_to(work)) for p in (work/"tools").glob("test*.mjs"))
        print("#72 with previous suites",flush=True)
        run(["node","--import","./tools/ts-resolve-hook.mjs","--test",*tests],126,work)
        run(["node",str(HERE/"test_visual.mjs")],17,work,OUTPUT=str(candidate))
        # Guard methods must be identical in #71 and #72, checked in build.py.
        # Point an ephemeral copy of the pinned fixture at the verified page hash.
        fixture=(suite/"fixture.mjs").read_text()
        old=digest((prior/APP/"page.tsx").read_bytes())
        require(fixture.count(old)==1,"Missing page pin")
        (root/"fixture.mjs").write_text(fixture.replace(old,full["files"][str(APP/"page.tsx")]))
        shutil.copyfile(suite/"check.mjs",root/"check.mjs")
        run(["node","--permission",f"--allow-fs-read={root}",f"--allow-fs-read={base/APP}","check.mjs"],
            21,root,BASE=str(base),OVERLAY=str(candidate),PAGE_ROOT=str(candidate),CONTROL="0")
        print("manifest",digest((candidate/"manifest.json").read_bytes()))
        if output:
            shutil.copytree(candidate,output)

if __name__=="__main__":
    if len(sys.argv) not in (3,4):
        raise SystemExit("verify.py CHECKOUT_70 CHECKOUT_71 [NEW_OUTPUT]")
    verify(Path(sys.argv[1]),Path(sys.argv[2]),Path(sys.argv[3]) if len(sys.argv)==4 else None)

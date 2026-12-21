"""Exercise the source overlay and selected Node suites using an unbound fixture tree."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os, subprocess, sys, shutil
from assemble import build, FEATURES, APP, digest, PINS

def verify(src):
    with TemporaryDirectory() as tmp:
        root=Path(tmp)
        original={p:digest((src/APP/p).read_bytes()) for p in PINS}
        def check(flags,name):
            dst=root/name
            result=build(src,dst,flags)
            for path,h in result['files'].items():
                assert digest((dst/path).read_bytes())==h
            page=(dst/APP/'page.tsx' if (dst/APP/'page.tsx').exists() else src/APP/'page.tsx').read_text()
            assert page.count('<AchievementHall ')==1
            assert page.count('<ModulePanel ')==1
            assert page.count('requestLog(')==(src/APP/'page.tsx').read_text().count('requestLog(')
            assert page.count('fetch(')==(src/APP/'page.tsx').read_text().count('fetch(')
            for flag,needle in zip(FEATURES,('<AchievementGallery ',None,'<Brief ','<Batch ','<Health ','<Trends ','<Drive ','<Mobile ','<RouteCard ')):
                if needle:
                    assert page.count(needle)==int(flag in flags), flag
            return result
        for f in FEATURES:
            check([f],f)
            check([v for v in FEATURES if v!=f],'without-'+f)
        a=check(FEATURES,'all')
        assert a==check(list(reversed(FEATURES)),'again')
        def rejects(source,dest,flags):
            try:
                build(source,dest,flags)
            except ValueError:
                return
            raise AssertionError("unsafe output accepted")
        rejects(src,root/'all',FEATURES)
        rejects(src,src/'nested',FEATURES)
        rejects(src,root/'unknown',['wrong'])
        drift=root/'drift'/APP
        drift.mkdir(parents=True)
        for key in PINS:
            shutil.copyfile(src/APP/key, drift/key)
        (drift/'page.tsx').write_text('changed')
        rejects(root/'drift',root/'unexpected',FEATURES)
        assert original=={p:digest((src/APP/p).read_bytes()) for p in PINS}
        print('PASS 9 singles + 9 omissions, deterministic full output, 4 refusal checks',flush=True)
        # Only app source and test modules. No bindings, configuration, APIs or env files.
        for name in ['baseline',*FEATURES,'all']:
            work=root/('run-'+name)
            for folder,patterns in [(APP,('*.tsx','*.ts','*.css','*.mjs')), (Path('tools'),('*.mjs',))]:
                (work/folder).mkdir(parents=True)
                for parent in [src,root/name]:
                    for pattern in patterns:
                        for path in (parent/folder).glob(pattern):
                            if path.is_file() and not path.is_symlink():
                                shutil.copyfile(path,work/folder/path.name)
            tests=sorted(str(p.relative_to(work)) for p in (work/'tools').glob('test*.mjs'))
            env=os.environ.copy()
            env.pop('V61_FIXTURE_ONLY',None)
            if name in FEATURES[2:]:
                shutil.copyfile(Path(__file__).parent/'test_next.mjs',work/'tools/test_next.mjs')
                tests.append('tools/test_next.mjs')
                env['V61_FIXTURE_ONLY']=name
            result=subprocess.run(['node','--import','./tools/ts-resolve-hook.mjs','--test',*tests],
                                  cwd=work,text=True,capture_output=True,env=env)
            expected={'baseline':91,'medals':99,'polish':97,'brief':94,'batch':97,'health':94,
                      'year':93,'vehicle':94,'mobile':92,'island':93,'all':126}
            if result.returncode or f'ℹ pass {expected[name]}' not in result.stdout.splitlines():
                print(result.stderr[:800])
                print('\n'.join(line[:200] for line in result.stdout.splitlines() if '✖' in line))
                raise RuntimeError(name)
            print(name,*(s for s in result.stdout.splitlines() if 'ℹ pass' in s or 'ℹ fail' in s),flush=True)

if __name__=='__main__':
    verify(Path(sys.argv[1]).resolve())

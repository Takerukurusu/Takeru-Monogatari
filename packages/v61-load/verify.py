"""Verify #74 offline, optionally exporting a source overlay outside this checkout."""
import argparse, importlib.util, json, shutil, subprocess, sys
from tempfile import TemporaryDirectory
from apply_load import HERE, APP, Path, digest, apply_load
from audit import audit

BASE=HERE.parents[1]
SITE=BASE/'sites-v23'
def check(ok,msg):
    if not ok:raise ValueError(msg)

def main(args):
    for p,h in [(SITE/'package.json','eb7b53ec5bdce1db5a8576b2ffc3b63ddd8c5fdee0f97dcb341674abbf69843a'),
                (SITE/'package-lock.json','eedaeab6870c0f70f9db869fcaa24abae9b0f945cbc9acb8a43b6e7ed6bcbfca'),
                (HERE/'input/verify.py','d9a5d6f4928967b207042cb44ea94d8cb0d064a4d86ce0e2e54a3fb3fd96d017'),
                (HERE/'input/compact.py','e92d22fe61ecb972bc522fe27b58b339c764936adc8cdf33350ab211922684a9')]:
        check(digest(p)==h,'Input changed: '+p.name)
    if args.out:
        out=args.out.resolve()
        check(not out.exists() and BASE not in out.parents,'Choose a new external path')
    sys.path.insert(0,str(HERE/'input'))
    spec=importlib.util.spec_from_file_location('suite73',HERE/'input/verify.py')
    suite=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(suite)
    suite.BASE=BASE
    with TemporaryDirectory() as tmp:
        root=Path(tmp)
        before,after=root/'before',root/'after'
        previous=suite.compact
        def combined(folder):
            previous(folder)
            shutil.copytree(folder,before)
            apply_load(folder)
        suite.compact=combined
        suite.run(after,False,args.render)
        report=audit(SITE,before,after)
        b,c=report['baseline'],report['candidate']
        check(len(c['boundaries'])==3,'Expected three dynamic imports')
        check(all(c['total'][k]<v for k,v in b['total'].items()),'Startup regression')
        for label in ('baseline','candidate'):print(label,report[label]['total'])
        if args.inventory:print(json.dumps(report,indent=2))
        if args.render:
            subprocess.run(['node',HERE/'test-load.cjs',after/APP],check=True)
        if args.profile:
            for overlay in (before,after):
                for src in (BASE/APP).glob('*'):
                    dst=overlay/APP/src.name
                    if src.suffix in ('.tsx','.ts','.mjs') and src.is_file() and not src.is_symlink() and not dst.exists():
                        shutil.copyfile(src,dst)
            data=root/'inventory.json'
            data.write_text(json.dumps(report))
            subprocess.run(['node','--no-warnings','--experimental-vm-modules',HERE/'profile.cjs',before/'sites-v23',after/'sites-v23',data],check=True)
        if args.out:
            paths=json.loads((after/'manifest.json').read_text())['files']
            out.mkdir(parents=True)
            for name in [*paths,'manifest.json']:
                (out/name).parent.mkdir(parents=True,exist_ok=True)
                shutil.copyfile(after/name,out/name)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',nargs='?',type=Path)
    for option in ('render','profile','inventory'):cli.add_argument('--'+option,action='store_true')
    main(cli.parse_args())

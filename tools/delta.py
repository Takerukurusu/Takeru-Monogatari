"""Build and replay a private source-only delta from immutable Git revisions."""
import hashlib, json, os, re, subprocess, sys, tempfile
from pathlib import Path

def git(*args, env=None):
    return subprocess.check_output(['git', *args], env=env)

def build(base, head, output):
    if not all(re.fullmatch('[0-9a-f]{40}', s) for s in (base, head)):
        raise ValueError('full commit SHA required')
    git('merge-base', '--is-ancestor', base, head)
    scope = 'sites-v23/'
    args = (base, head, '--', scope)
    paths = git('diff', '--no-renames', '--name-only', '-z', *args).decode().split('\0')[:-1]
    if not paths:
        raise ValueError('empty delta')
    for name in paths:
        path = Path(name)
        if not (name in ('sites-v23/package.json','sites-v23/package-lock.json') or
                (name.startswith('sites-v23/app/') and path.suffix in ('.ts','.tsx','.css') and
                 not re.search(r'profile|credential|secret|owner\.ts|\.env',name,re.I))):
            raise ValueError('manual path review required')
        for rev in (base,head):
            entry = git('ls-tree',rev,'--',name)
            if entry and not entry.startswith(b'100644 blob '):
                raise ValueError('unexpected mode')
    patch = git('diff','--no-ext-diff','--no-textconv','--no-renames','--binary','--full-index',*args)
    with tempfile.TemporaryDirectory() as tmp:
        env = dict(os.environ, GIT_INDEX_FILE=tmp+'/index')
        git('read-tree',base,env=env)
        subprocess.run(['git','apply','--cached','--whitespace=nowarn','-'],input=patch,env=env,check=True)
        git('diff','--cached','--quiet',head,'--',scope,env=env)
    manifest = dict(base=base,head=head,paths=paths,sha256=hashlib.sha256(patch).hexdigest(),
                    replay='PASS', release='HOLD', review='Inspect content privately before sharing')
    out=Path(output).resolve()
    if out.is_relative_to(Path(git('rev-parse','--show-toplevel').decode().strip()).resolve()):
        raise ValueError('output must be outside checkout')
    out.mkdir(mode=0o700)
    (out/'source.patch').write_bytes(patch)
    (out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')

if __name__=='__main__':
    build(*sys.argv[1:])

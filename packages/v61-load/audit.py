"""Conservative source/lockfile inventory. No install, build, evaluation or network."""
from collections import defaultdict
from pathlib import Path
import json, gzip, re, posixpath

# Literal ES imports/exports (including type-only for inventory), import(), require().
NAMED=re.compile(r"""(?m)^\s*(?:import|export)\s+(type\s+)?(?:[^;\n"']*?\{[^}]*\}[^;\n"']*?|[^;\n"']*?)\s*from\s*["']([^"']+)["']""")
SIDE=re.compile(r"""(?m)^\s*import\s*["']([^"']+)["']""")
DYNAMIC=re.compile(r"""(?:import|require)\s*\(\s*["']([^"']+)["']\s*\)""")
def pkg(s):
    return '/'.join(s.split('/')[:2 if s.startswith('@') else 1])

def files(root):
    result={}
    for p in root.rglob('*'):
        if not p.is_file() or p.is_symlink() or p.suffix not in ('.ts','.tsx','.mjs','.mts','.js','.css'):continue
        rel=p.relative_to(root)
        if rel.parts[0] not in ('app','db','components','lib','hooks','scripts','worker','examples','vendor') and len(rel.parts)>1: continue
        result[rel.as_posix()]=p.read_text()
    return result

def graph(sources):
    edges=defaultdict(set)
    lazy=defaultdict(set)
    used=defaultdict(set)
    for path,s in sources.items():
        for typ,name in NAMED.findall(s)+[('',n) for n in SIDE.findall(s)]+[('lazy',n) for n in DYNAMIC.findall(s)]:
            if not name.startswith(('.', '@/')):
                used[pkg(name)].add(path)
                continue
            if typ and typ!='lazy':continue
            target=name[2:] if name.startswith('@/') else posixpath.normpath(posixpath.join(posixpath.dirname(path),name))
            candidates=[target]+[target+ext for ext in ('.tsx','.ts','.mjs','.mts','/index.ts','/index.tsx')]
            dep=next((p for p in candidates if p in sources),None)
            if dep:(lazy if typ=='lazy' else edges)[path].add(dep)
            elif path.startswith('app/') and name.startswith('.') and not name.endswith('.json'):
                raise ValueError(f'Unresolved {path} {name}')
    def closure(roots):
        seen=set()
        todo=list(roots)
        while todo:
            p=todo.pop()
            if p not in seen:
                seen.add(p)
                todo.extend(edges[p])
        return seen
    initial=closure(['app/page.tsx','app/layout.tsx'])
    def measure(paths):
        raw=b'\n'.join(sources[p].encode() for p in sorted(paths) if not p.endswith('.css'))
        return {'modules':len([p for p in paths if not p.endswith('.css')]),'source':len(raw),'gzip':len(gzip.compress(raw,mtime=0))}
    branches={}
    for page in sorted(initial):
        for entry in sorted(lazy[page]):
            left=closure([entry])-initial
            branches[entry]={'paths':sorted(left),**measure(left)}
    return {'initial':sorted(initial),'total':measure(initial),'boundaries':branches},used

def audit(site,before,after):
    deps=json.loads((site/'package.json').read_text())['dependencies']
    packages=json.loads((site/'package-lock.json').read_text())['packages']
    if packages['']['dependencies']!=deps:raise ValueError('Manifest/lock mismatch')
    versions=defaultdict(set)
    for path,meta in packages.items():
        if path and 'version' in meta:versions[path.split('node_modules/')[-1]].add(meta['version'])
    old=files(site)
    old.update(files(before/'sites-v23'))
    new=old|files(after/'sites-v23')
    baseline,_=graph(old)
    candidate,used=graph(new)
    direct={}
    for name in sorted(deps):
        paths=sorted(used[name])
        role=('initial' if set(paths)&set(candidate['initial']) else
              'framework' if name=='react-dom' else
              'server' if any(p.startswith(('app/','db/','worker/')) for p in paths) else
              'other source' if paths else 'no direct literal')
        direct[name]={'role':role,'locked':packages['node_modules/'+name]['version'],'uses':paths}
    multi={k:sorted(v) for k,v in sorted(versions.items()) if len(v)>1}
    return {'direct':direct,'multi':multi,'scanned':len(new),'baseline':baseline,'candidate':candidate,
            'removed':sorted(set(baseline['initial'])-set(candidate['initial']))}

if __name__=='__main__':
    import sys
    result=audit(*map(Path,sys.argv[1:4]))
    print(json.dumps(result,indent=2))

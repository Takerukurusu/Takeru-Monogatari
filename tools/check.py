"""Offline checks. No extraction, network, hooks or package installation."""
import hashlib, re, stat, subprocess, sys, unicodedata, zipfile
from pathlib import Path

blocked = re.compile(r'(^|/)(\.git|\.env[^/]*|\.npmrc|\.netrc|\.ssh|\.aws|upload|intake|node_modules|[^/]*(?:credential|secret|session|cookie|savegame|save[-_ ]?slot|backup|存档|私钥)[^/]*|saves?|id_rsa|id_ed25519)(/|$)|\.(?:pem|key|p12|pfx|sqlite[^/]*|db|dump|sql|log|bak|sav|zip|tar|gz|xz|bz2|7z|rar|tgz|exe|dll|bin|jar|class|csv|jsonl|map)$',re.I)
secret = re.compile(rb'-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-)[A-Za-z0-9_-]{18,}|AKIA[A-Z0-9]{16}|(?:api[_-]?key|password|token|secret)["\x27]?\s*[:=]\s*["\x27][^"\x27\n]{8,}["\x27]',re.I)
def require(ok, reason):
    if not ok:
        raise ValueError(reason)

def namecheck(name, archive=False):
    key = unicodedata.normalize('NFKC', name).casefold()
    require(not re.search(r'[\\:\x00-\x1f]',key) and all(x and not x.endswith((' ','.')) for x in key.split('/')), 'unsafe path')
    require(len(key)<=1024 and key.count('/')<=64, 'path limit')
    candidate = key
    if archive:
        parent, _, leaf = key.rpartition('/')
        if leaf in ('.env.example', '.env.sample', '.env.template') or leaf.endswith('.sql'):
            candidate = (parent + '/' if parent else '') + (leaf[:-4] if leaf.endswith('.sql') else 'template')
        require(not re.search(r'(^|/)(uploads|databases?|save[-_ ]?\d+|save\.json|users\.json|records\.json|[^/]*\.env)(/|$)', key), 'restricted data')
    require(not blocked.search(candidate),'restricted file category')
    return key

def classify(key, data):
    require(not secret.search(data) and not re.search(
        rb'(?im)^[ \t]*(?:export[ \t]+)?\w*(?:token|password|secret|api_?key)[ \t]*=[ \t]*(?!["\x27]{2}\s*$)\S+|(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?)://|["\x27](?:save_?slot|savegame|session_?id)["\x27]\s*:', data),
        'possible sensitive content')
    require(not data.startswith((b'SQLite format 3', b'PK\x03\x04', b'MZ', b'\x7fELF', b'\x1f\x8b')), 'unexpected format')
    suffix = Path(key).suffix
    if suffix in ('.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.avif',
                  '.woff', '.woff2', '.ttf', '.otf'):
        return 'REVIEW'
    require(b'\0' not in data, 'binary')
    body = data.decode('utf-8-sig')
    if suffix == '.sql':
        require(bool(re.search(r'\bcreate\s+(?:table|index|view)\b', body, re.I))
                and not re.search(r'\b(insert|copy|replace|update|delete|merge|values|load|attach)\b', body, re.I),
                'possible dump')
        return 'REVIEW'
    if key.split('/')[-1].startswith('.env.'):
        require(all(re.fullmatch(r'\s*(?:#.*|[A-Za-z_]\w*\s*=\s*(?:""|\x27\x27)?)?\s*', line)
                    for line in body.splitlines()), 'nonempty template')
        return 'REVIEW'
    if key.split('/')[-1]=='.npmrc':
        require(not re.search(r'(?i)auth|token|password|secret', body),
                'credential config')
        return 'REVIEW'
    if re.search(r'(?:example|sample|template|config)', key):
        return 'REVIEW'
    return 'SOURCE' if suffix in ('.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.css', '.html', '.py', '.md') else 'REVIEW'


def intake(path):
    size=Path(path).stat().st_size
    require(size<=256*1024**2,'archive size')
    with zipfile.ZipFile(path) as z:
        entries=z.infolist()
        require(0<len(entries)<=5000,'entry count')
        seen=set()
        files=set()
        total=0
        for e in entries:
            key=namecheck(e.orig_filename.removesuffix('/'), archive=True)
            require(key not in seen,'duplicate name')
            seen.add(key)
            if not e.is_dir():
                files.add(key)
            require(e.compress_type in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED), 'compression')
            mode=stat.S_IFMT(e.external_attr>>16)
            require(mode in (0,stat.S_IFDIR if e.is_dir() else stat.S_IFREG) and not e.flag_bits&1,'special or encrypted entry')
            total+=e.file_size
            require(e.file_size<=16*1024**2 and total<=128*1024**2 and e.file_size<=max(1,e.compress_size)*200,'size or compression limit')
        require(files, 'no files')
        for key in seen:
            require(not any(str(parent) in files for parent in Path(key).parents), 'path collision')
        counts = {'SOURCE': 0, 'REVIEW': 0}
        for e in entries:
            if not e.is_dir():
                key = namecheck(e.orig_filename, archive=True)
                counts[classify(key, z.read(e))] += 1
    with open(path,'rb') as f:
        print('Manual review required.', counts, 'Entries:',len(entries),'Bytes:',total,'SHA256:',hashlib.file_digest(f,'sha256').hexdigest())
    return counts


# Exact tracked paths whose names trip the archive-oriented blocked
# patterns (backup/session/.npmrc/.sql) but are reviewed docs, code,
# config and schema-only migrations. This allowlist applies only to the
# repo() name check: contents still get the secret scan below plus the
# classify() guards, and archive intake() keeps blocking these names.
REPO_NAME_ALLOWLIST={
    'docs/development/PANEL_BACKUP.md',
    'sites-v23/.npmrc',
    'sites-v23/drizzle/0000_sparkling_amphibian.sql',
    'sites-v23/drizzle/0001_thick_sumo.sql',
    'sites-v23/scripts/connector-preview/connector-preview-session.mjs',
}


def repo():
    root=Path.cwd()
    names=set(subprocess.check_output(['git','ls-files','-z']).decode().split('\0'))-{''}
    for name in names:
        if name not in REPO_NAME_ALLOWLIST:
            namecheck(name)
        p=Path(name)
        require(not p.is_symlink() and p.resolve().is_relative_to(root) and p.is_file(),'unexpected file')
        data=p.read_bytes()
        require(not secret.search(data),'possible credential')
        if name in REPO_NAME_ALLOWLIST:
            classify(name,data)
        if p.suffix=='.md':
            for link in re.findall(r'(?:\]\(|(?:href|src)=")([^")]+)',data.decode()):
                if link.startswith(('https://','http://','#')):continue
                dest=(p.parent/link.split('#')[0]).resolve().relative_to(root).as_posix()
                require(dest in names or any(n.startswith(dest+'/') for n in names),'missing local link in '+name+': '+dest)
    homes=['README.md','README.en.md','README.ja.md']
    for home in homes:
        body=Path(home).read_text()
        require(home in names and 'assets/brand/monogatari.svg' in body and all(x in body for x in homes if x!=home),'README navigation')
    print('Checked tracked files:',len(names))
    subprocess.run(['node','--test',*[str(p.relative_to('labs')) for p in sorted(Path('labs/tests').glob('*.test.mjs'))]],cwd='labs',check=True)

if __name__=='__main__':
    try:
        if len(sys.argv)==2: intake(sys.argv[1])
        elif len(sys.argv)==1: repo()
        else: sys.exit('Usage: python3 tools/check.py [archive.zip]')
    except ValueError as err:
        sys.exit('STOP: '+(str(err) if type(err) is ValueError and not sys.argv[1:] else 'BLOCK: Review archive locally. No content exported.'))
    except Exception:
        sys.exit('BLOCK: check failed. Review locally.')

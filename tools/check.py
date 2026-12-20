"""Offline checks. No extraction, network, hooks or package installation."""
import hashlib, re, stat, subprocess, sys, unicodedata, zipfile
from pathlib import Path

blocked = re.compile(r'(^|/)(\.git|\.env[^/]*|\.npmrc|\.netrc|\.ssh|\.aws|upload|intake|node_modules|\.github/workflows|[^/]*(?:credential|secret|session|cookie|savegame|save[-_ ]?slot|backup|存档|私钥)[^/]*|saves?|id_rsa|id_ed25519)(/|$)|\.(?:pem|key|p12|pfx|sqlite[^/]*|db|dump|sql|log|bak|sav|zip|tar|gz|xz|bz2|7z|rar|tgz|exe|dll|bin|jar|class|csv|jsonl|map)$',re.I)
secret = re.compile(rb'-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-)[A-Za-z0-9_-]{18,}|AKIA[A-Z0-9]{16}|(?:api[_-]?key|password|token|secret)["\x27]?\s*[:=]\s*["\x27][^"\x27\n]{8,}["\x27]',re.I)
def require(ok, reason):
    if not ok:
        raise ValueError(reason)

def namecheck(name):
    key = unicodedata.normalize('NFKC', name).casefold()
    require(not re.search(r'[\\:\x00-\x1f]',key) and all(x and not x.endswith((' ','.')) for x in key.split('/')), 'unsafe path')
    require(not blocked.search(key),'restricted file category')
    return key

def intake(path):
    size=Path(path).stat().st_size
    require(size<=256*1024**2,'archive size')
    with zipfile.ZipFile(path) as z:
        entries=z.infolist()
        require(0<len(entries)<=5000,'entry count')
        seen=set()
        total=0
        for e in entries:
            key=namecheck(e.orig_filename.removesuffix('/'))
            require(key not in seen,'duplicate name')
            seen.add(key)
            mode=stat.S_IFMT(e.external_attr>>16)
            require(mode in (0,stat.S_IFDIR if e.is_dir() else stat.S_IFREG) and not e.flag_bits&1,'special or encrypted entry')
            total+=e.file_size
            require(e.file_size<=16*1024**2 and total<=128*1024**2 and e.file_size<=max(1,e.compress_size)*200,'size or compression limit')
        require(any(not e.is_dir() for e in entries),'no files')
        for e in entries:
            if e.is_dir(): continue
            data=z.read(e)
            require(b'\0' not in data and not secret.search(data),'binary or possible credential')
            data.decode('utf8')
    with open(path,'rb') as f:
        print('Manual review required. Entries:',len(entries),'Bytes:',total,'SHA256:',hashlib.file_digest(f,'sha256').hexdigest())

def repo():
    root=Path.cwd()
    names=set(subprocess.check_output(['git','ls-files','-z']).decode().split('\0'))-{''}
    for name in names:
        namecheck(name)
        p=Path(name)
        require(not p.is_symlink() and p.resolve().is_relative_to(root) and p.is_file(),'unexpected file')
        data=p.read_bytes()
        require(not secret.search(data),'possible credential')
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
        sys.exit('STOP: '+(str(err) if type(err) is ValueError and not sys.argv[1:] else 'Review archive locally. No content exported.'))
    except Exception:
        sys.exit('STOP: check failed. Review locally.')

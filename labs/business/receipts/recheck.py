"""Node 24.24, Python 3.12. Offline copies only. No writes to the input trees."""
import os
import re
import subprocess
import sys
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
PROFILES = {
    "106": ("9e132532ac3bbe1353b6de73beb707bff5102212ef777a1511f0ba567f5283a9",
            "77022c0db6d3809828e66c20f4bf2196949cd59f01d55e09577006914b627862"),
    "110": ("ad1a65ddd2d4670381995a5056d86dd862983d916f92292d8a3b93d6016ad6e1",
            "3cc107944e88a9d65b8f5ed4598574cba379d7949c427d705a97f2beee44f3e5"),
}

def checked(file, pin):
    content = file.read_bytes()
    if sha256(content).hexdigest() != pin:
        raise ValueError('unrecognized input')
    return content.decode()

def once(text, old, new):
    if text.count(old) != 1:
        raise ValueError('unexpected adapter boundary')
    return text.replace(old, new)

def prepare(temp, profile, fixture):
    page, vault = PROFILES[profile]
    # #71 fixture and QA12. Retain all assertions, change only route and page pins.
    old = '31dc520519bdbc791cb88e2fdff4276561284a6434f0e97c2690679cd280d910'
    helper = once(checked(fixture, old),
                  '7096afbb188508298e0a74bb575a4b9d812cd68a98d955417db711169b193c9f',
                  '35acfade837870affd480cb51c3d9b7a4bf730359cda0beb5aa398a204e5a1a9')
    (temp/'fixture.mjs').write_bytes(helper.encode())
    s = checked(HERE/'undo-boundary.mjs',
                'f25494ecc67cffdf7af96f7592425aa0f000f0a198622678ee058adce1ed396b')
    s = once(s, old, sha256(helper.encode()).hexdigest())
    s = once(s, 'cf95d768e37ad3aacd3e36bf0ec99126c96b3cc90a4851f428b8fc81d4147837', page)
    (temp/'quick.mjs').write_bytes(s.encode())
    # QA13 used one shared portable.ts. Now select the correct side per operation.
    s = checked(HERE/'import-undo.mjs',
                '30060d1aaa9f755e98812545c7dde500a698b871e27803a916af74b1dbe879fa')
    s = once(s, 'e8c885e1d7a5a6b0c780502c6aba3982491ae1021466ea341b7ce758116c1c5c', vault)
    prev = '95184a7efd361405e0ffe5db7a552072525bd8679660ecf2239bb39e2648568b'
    new = 'a910675fcbfe321feca2ad562731c3772cf38fefcc401369f0a420a95d2a9ac6'
    s = once(s, f"const portable=pinned(dir,'portable.ts','{prev}')",
             f"const dest=pinned(dir,'portable.ts','{new}')")
    s = once(s, f"assert.equal(pinned(oldDir,'portable.ts','{prev}'),portable)",
             f"const src=pinned(oldDir,'portable.ts','{prev}')")
    s = once(s, 'part(portable,', 'part(receiver?dest:src,')
    (temp/'backup.mjs').write_bytes(s.encode())

def run(temp, profile, root, old, core, pw, mode, zone):
    app = root/'sites-v23/app'
    env = dict(PATH=os.environ['PATH'], TZ=zone, BASE=str(root), PAGE_ROOT=str(root),
               OVERLAY=str(temp), NODE_PATH=str(pw.parent), NO_COLOR='1')
    target = temp/'sites-v23/app'
    target.mkdir(parents=True)
    source = checked(core,'7d26c934efb6befeb23b5a069fed6f3debb8fc24426832ba5b0b741ec8e332f2')
    (target/'next-core.ts').write_bytes(source.encode())
    allowed = [temp, pw, '/proc/sys/fs/binfmt_misc/WSLInterop', '/run/WSL',
               old/'data.ts', old/'portable.ts']
    allowed += [app/f for f in ['page.tsx','api/route.ts','data.ts','store.ts','vault.tsx','portable.ts']]
    command = ['node','--permission'] + ['--allow-fs-read='+str(p) for p in allowed]
    failed = 0
    for name, total, args in [('quick',12,[temp/'fixture.mjs','main']),
                              ('backup',18,[old,app,'playwright'])]:
        proc = subprocess.run(command+[temp/(name+'.mjs'),*args,mode],env=env,
                              cwd=temp,capture_output=True,text=True,timeout=90)
        counts = dict(re.findall(r'^ℹ (\w+) (\d+)$',proc.stdout,re.M))
        if (counts.get('tests')!=str(total) or
                any(counts.get(k)!='0' for k in ['skipped','cancelled','todo']) or
                int(counts.get('pass',-1))+int(counts.get('fail',-1))!=total or
                proc.returncode!=int(counts.get('fail')!='0')):
            raise ValueError('incomplete test run')
        print(profile,zone,mode,name,counts['pass']+'/'+str(total))
        failed += int(counts['fail'])
    return int(failed>0)

if __name__=='__main__':
    profile, root, old, core, fixture, pw, mode, zone = sys.argv[1:]
    if mode not in ('strict','replay') or zone not in ('Asia/Tokyo','UTC'):
        raise SystemExit(2)
    try:
        with TemporaryDirectory() as tmp:
            folder=Path(tmp)
            prepare(folder,profile,Path(fixture))
            rc=run(folder,profile,Path(root).resolve(),Path(old).resolve(),Path(core),
                   Path(pw).resolve(),mode,zone)
    except (ValueError,KeyError,OSError,subprocess.TimeoutExpired):
        raise SystemExit(2)
    raise SystemExit(rc)

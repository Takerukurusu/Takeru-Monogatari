"""Run the pinned npm test command on temporary fixtures only, without installation."""
import json
import os
import subprocess
import sys
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
TOOLS = {
    'run_v61_gate.mjs': '52b7b9ef4477f0e2b171751d577d60f2d55999874ea78775a1931bfa5c4d53ff',
    'ts-resolve-hook.mjs': '67848390aced6245ea5bc1a50d1118a8971436ff88b30459c9c6a7a252c2fee5',
}
PACKAGES = {
    '86d94077c1cdbc06a2a635ed91202fe8cf7619326a056e53bf64e42eef059fe0': '12303ae0',
    '87e8692f31edcaea0ae5e9163267a14f783eaac1a9c507a79395cdf41b56b111': '83de8302',
}

def require(ok):
    if not ok:
        raise ValueError('unexpected input or execution result')

def verify(root, manifest, tmp):
    raw = manifest.read_bytes()
    label = PACKAGES[sha256(raw).hexdigest()]
    scripts = json.loads(raw)['scripts']
    require(scripts['test']=='cd .. && node tools/run_v61_gate.mjs')
    require(scripts['typecheck']=='tsc --noEmit')
    require(not {'pretest','posttest'}.intersection(scripts))
    project, tools = tmp/'sites-v23', tmp/'tools'
    project.mkdir()
    tools.mkdir()
    (project/'package.json').write_text(json.dumps({'private':True,'scripts':{'test':scripts['test']}}))
    env = dict(PATH=os.environ['PATH'], HOME=str(tmp), TMPDIR=str(tmp),
               npm_config_cache=str(tmp/'cache'), npm_config_userconfig=os.devnull,
               npm_config_offline='true', npm_config_update_notifier='false',
               npm_config_audit='false', npm_config_ignore_scripts='true')
    def call(cmd, cwd, rc=0):
        result = subprocess.run(cmd, cwd=cwd, env=env, capture_output=True,
                                text=True, timeout=30)
        require(result.returncode==rc)
        return result.stdout
    inventory=json.loads(call(['node',str(HERE/'main-inventory.mjs'),str(root),'--inventory'],tmp))
    require(inventory==dict(matchingInputs='12303ae0',scripts=51,tests=36,issues=None))
    for name,pin in TOOLS.items():
        data=(root/'tools'/name).read_bytes()
        require(sha256(data).hexdigest()==pin)
        (tools/name).write_bytes(data)
    def npm(*args,rc=0):
        return call(['npm','--offline','--silent','test','--',*args],project,rc)
    # Use only filenames for discovery. Never run the repo suites in this probe.
    names=sorted(p.name for p in (root/'tools').glob('test_*.mjs'))
    require(len(names)==36)
    for name in names:
        (tools/name).touch()
    listed=npm('--list').splitlines()
    require(listed[:-1]==[str(tools/name) for name in names])
    for name in names:
        (tools/name).unlink()
    (project/'marker.ts').write_text('export const value: number = 1')
    (tools/'test_root.mjs').write_text("""
import {value} from '../sites-v23/marker'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
test('root and hook',()=>{
  assert.ok(existsSync('sites-v23/marker.ts'))
  assert.equal(value,1)
  assert.equal(process.env.TZ,'Asia/Tokyo')
})
""")
    (tools/'test_fail.mjs').write_text("import test from 'node:test';test('negative',()=>{throw Error('synthetic')})")
    passed=json.loads(npm('--only','root','--json'))
    require(passed['summary']==dict(total=1,passed=1,failed=0))
    failed=json.loads(npm('--json',rc=1))
    require(failed['summary']==dict(total=2,passed=1,failed=1))
    npm('--only','no-match','--list',rc=2)
    # Direct invocation from the application subdirectory must fail the cwd control.
    negative=json.loads(call(['node','../tools/run_v61_gate.mjs','--only','root','--json'],project,1))
    require(negative['summary']==dict(total=1,passed=0,failed=1))
    print(label,'discovery=36 synthetic checks=5/5')

if __name__=='__main__':
    try:
        with TemporaryDirectory() as tmp:
            verify(Path(sys.argv[1]).resolve(), Path(sys.argv[2]), Path(tmp))
    except (ValueError,KeyError,IndexError,OSError,subprocess.TimeoutExpired):
        raise SystemExit('Cannot confirm package entry or control outcomes')

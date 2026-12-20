from pathlib import Path
import subprocess, tempfile, json
tool=Path(__file__).with_name('delta.py').resolve()
with tempfile.TemporaryDirectory() as tmp:
    repo=Path(tmp)/'repo'
    app=repo/'sites-v23/app'
    app.mkdir(parents=True)
    def git(*args):
        return subprocess.check_output(['git',*args],cwd=repo).decode().strip()
    def commit():
        git('add','.')
        git('-c','user.name=QA','-c','user.email=qa@example.invalid','commit','-qm','fixture')
        return git('rev-parse','HEAD')
    git('init','-q')
    (app/'old.ts').write_text('old')
    base=commit()
    (app/'old.ts').unlink()
    (app/'new.ts').write_text('new')
    (repo/'notes.md').write_text('outside')
    head=commit()
    def run(a,b,out):
        return subprocess.run(['python3',tool,a,b,Path(tmp)/out],cwd=repo,capture_output=True).returncode
    assert run(base,head,'out')==0
    assert len(json.loads((Path(tmp)/'out/manifest.json').read_text())['paths'])==2
    assert run(base,head,'out') and run(head,base,'back') and run(base,head,'repo/out')
    (app/'.env').write_text('dummy')
    assert run(base,commit(),'blocked')
    assert not git('status','--porcelain')
    print('delta replay and rejection tests PASS')

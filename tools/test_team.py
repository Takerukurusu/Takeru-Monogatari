import copy
from pathlib import Path
import tempfile
import unittest
import subprocess
from unittest.mock import patch
import team

S='1'*40
H='2'*40
N='3'*40

def task(key,phase='review'):
    return dict(issue=int(key),title='Example',work='test-'+key,phase=phase,
                owner='Business',reviewer='Muse',priority='P0',base='integration/test',
                start=S,head=H,branch='business/'+key,files=['app/'+key],
                proof='isolated',next='review',needs={})

def fixture():
    return dict(schema=1,production=dict(sha=N,version='fixture',receipt='mock'),release=dict(hold=True,reason='pending'),
                bases={'integration/test':S},tasks={'1':task('1'),'2':task('2')},history=[])

def seen(h=H):
    return dict(base=S,head=h,ancestors=[S,H],paths=['app/1'])

class Checks(unittest.TestCase):
    def setUp(self):
        self.d=fixture()
        self.a=self.d['tasks']['1']
        self.b=self.d['tasks']['2']

    def test_separate(self):
        self.assertEqual(len(team.validate(self.d)),2)
        team.match(self.a,seen())

    def test_duplicate(self):
        for key in ('issue','work','branch'):
            bad=fixture()
            bad['tasks']['2'][key]=self.a[key]
            self.assertRaises(ValueError,team.validate,bad)

    def test_reservations(self):
        for value in ['app','app/1/a.ts','APP/1','app/../z','app//foo','/app/1']:
            self.b['files']=[value]
            self.assertRaises(ValueError,team.validate,self.d)
        self.b['files']=['app/10']
        team.validate(self.d)

    def test_stale_start(self):
        self.d['bases'][self.a['base']]=H
        self.assertRaises(ValueError,team.validate,self.d)

    def test_deps(self):
        self.b['needs']={'1':N}
        self.assertRaises(ValueError,team.validate,self.d)
        self.a.update(phase='integrated',merged=N,tested=H,tested_by='Muse',qa='review')
        team.validate(self.d)
        proof=dict(seen(),paths=['app/2'])
        self.assertRaises(ValueError,team.match,self.b,proof)
        proof['ancestors'].append(N)
        team.match(self.b,proof)

    def test_cycle(self):
        self.a.update(phase='ready',head=S,needs={'2':H})
        self.b.update(phase='ready',head=S,needs={'1':H})
        self.assertRaises(ValueError,team.validate,self.d)

    def test_bad_evidence(self):
        for changes in [dict(paths=[]),dict(paths=['app/2']),dict(base=N),dict(ancestors=[]),dict(head=N)]:
            self.assertRaises(ValueError,team.match,self.a,{**seen(),**changes})

    def test_two_reviewers(self):
        first=team.transition(self.d,'1','Muse','review','start',evidence=seen())
        self.assertRaises(ValueError,team.transition,first,'1','Muse','review','duplicate',evidence=seen())
        self.assertRaises(ValueError,team.transition,first,'1','Business','accept','self',evidence=seen())

    def test_pause_takeover(self):
        self.a['phase']='working'
        paused=team.transition(self.d,'1','Business','pause','resume test',N,'Personal',seen(N))
        self.assertRaises(ValueError,team.transition,paused,'1','Business','claim','wrong',evidence=seen(N))
        new=team.transition(paused,'1','Personal','claim','do',evidence=seen(N))
        self.assertEqual(new['tasks']['1']['head'],N)
        self.assertEqual(self.a['head'],H)

    def test_reject_resubmit(self):
        self.a['phase']='checking'
        d=team.transition(self.d,'1','Muse','reject','change',evidence=seen())
        d=team.transition(d,'1','Business','claim','fix',evidence=seen())
        d=team.transition(d,'1','Business','submit','tests',N,evidence=seen(N))
        self.assertEqual(d['tasks']['1']['phase'],'review')
        self.assertRaises(ValueError,team.match,d['tasks']['1'],seen())

    def test_approval_scope(self):
        self.a['phase']='checking'
        d=team.transition(self.d,'1','Muse','accept','pass',evidence=seen())
        self.assertRaises(ValueError,team.release,d,'1',seen())
        d['release'].update(hold=False,task='1',head=H,production=N)
        self.assertRaises(ValueError,team.release,d,'1',seen())
        d['release'].update({k:'fixture' for k in ['producerApproval','personalDiff','rollback','build','regression','privacy']})
        self.assertIn('No deployment',team.release(d,'1',seen()))
        d['tasks']['1']['impact']=['app/joint']
        d['tasks']['2']['impact']=['app/joint']
        self.assertRaises(ValueError,team.release,d,'1',seen())
        d['release']['impactReview']={'2':H}
        self.assertIn('No deployment',team.release(d,'1',seen()))
        d['tasks']['1']['head']=N
        self.assertRaises(ValueError,team.validate,d)

    def test_stale_dashboard(self):
        with tempfile.TemporaryDirectory() as d:
            r=Path(d)
            team.sync(self.d,True,r)
            team.sync(self.d,False,r)
            (r/'ROADMAP.md').write_text('drift')
            self.assertRaises(ValueError,team.sync,self.d,False,r)

    def test_previous_revision_required(self):
        self.a['phase']='working'
        self.assertRaises(ValueError,team.transition,self.d,'1','Business','submit','rewrite',N,None,dict(seen(N),ancestors=[S]))

    def test_remote_diff(self):
        with tempfile.TemporaryDirectory() as tmp:
            base=Path(tmp)
            def git(*args):
                return subprocess.check_output(['git','-c','user.name=Fixture','-c','user.email=fixture@example.invalid',*args],cwd=base,text=True).strip()
            git('init','-q','-b','integration/test')
            git('commit','-qm','fixture','--allow-empty')
            self.a['start']=git('rev-parse','HEAD')
            git('switch','-q','-c',self.a['branch'])
            (base/'app').mkdir()
            (base/'app/1').write_text('fictional')
            git('add','app');git('commit','-qm','work')
            self.a['head']=git('rev-parse','HEAD')
            git('remote','add','origin',str(base))
            with patch.object(team,'ROOT',base):
                team.match(self.a,team.observe(self.a))
                git('commit','--allow-empty','-qm','moved')
                self.assertRaises(ValueError,team.observe,self.a)

    def test_real_git_race(self):
        with tempfile.TemporaryDirectory() as tmp:
            def run(where,*args,ok=True):
                result=subprocess.run(['git','-c','user.name=Fixture','-c','user.email=fixture@example.invalid',*args],
                   cwd=where,capture_output=True,text=True)
                if ok:self.assertEqual(result.returncode,0,result.stderr)
                return result
            root=Path(tmp)
            run(root,'init','--bare','central.git')
            for i in ('one','two'):
                run(root,'clone','central.git',i)
                repo=root/i
                run(repo,'switch','-c',team.LIVE) if i=='one' else run(repo,'switch',team.LIVE)
                if i=='one':
                    (repo/'log').write_text('initial')
                    run(repo,'add','log');run(repo,'commit','-m','initial')
                    run(repo,'push','origin',team.LIVE)
                (repo/'log').write_text(i)
                run(repo,'commit','-am','claim')
            run(root/'one','push','origin',team.LIVE)
            self.assertNotEqual(run(root/'two','push','origin',team.LIVE,ok=False).returncode,0)
            with patch.object(team,'ROOT',root/'two'):
                self.assertRaises(ValueError,team.guard)

if __name__=='__main__':unittest.main()

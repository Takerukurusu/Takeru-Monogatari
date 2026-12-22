"""Takeru Monogatari coordination. Offline by default. Never push or deploy."""
import argparse
import copy
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
STATE = 'TEAM_STATE.json'
LIVE = 'coordination/live'
URL = 'https://github.com/Takerukurusu/Takeru-Monogatari'
PEOPLE = {'拾音','Business','Muse','Personal'}
PHASES = {'ready','working','paused','review','checking','accepted','integrated'}
SHA = re.compile('[0-9a-f]{40}')
ACTIVE = {'working','paused','review','checking','accepted'}

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def norm(s):
    return unicodedata.normalize('NFKC',s).casefold().strip()

def safe(path):
    require(isinstance(path,str) and re.fullmatch(r'[\w./@+\-]+',path) and
            not set(path.split('/')) & {'','.','..','.git','private','.env'},'invalid scope '+str(path))
    return norm(path)

def overlap(a,b):
    return a==b or a.startswith(b+'/') or b.startswith(a+'/')

def valid_ref(name):
    safe(name)
    require(not name.startswith('-') and '..' not in name and not name.endswith(('.lock','.')),'invalid ref')

def validate(db):
    require(db['schema']==1 and SHA.fullmatch(db['production']['sha']),'invalid ledger')
    tasks=db['tasks']
    seen=set()
    locked={}
    branches=set()
    require(type(db['release']['hold']) is bool,'invalid hold')
    if 'archive' in db:
        archive=db['archive']
        require(SHA.fullmatch(archive['sha']) and type(archive['count']) is int and archive['count']>=0 and len(set(archive['closed_issues']))==archive['count'],'bad archive evidence')
    if 'tracking' in db:
        ids=[t['issue'] for t in db['tracking']]
        require(len(ids)==len(set(ids)) and all(type(t['issue']) is int and t['issue']>0 and t['title'].strip() and t['state'].strip() and t['next'].strip() for t in db['tracking']),'bad issue tracking')
    for branch,sha in db['bases'].items():
        valid_ref(branch)
        require(SHA.fullmatch(sha),'bad base SHA')
    for key,t in tasks.items():
        require(re.fullmatch('[A-Z0-9-]+',key) and t['phase'] in PHASES,key+' invalid task')
        require(t['owner'] in PEOPLE and t['reviewer'] in PEOPLE and t['owner']!=t['reviewer'],key+' self review')
        require(type(t['issue']) is int and t['issue']>0 and t['files'] and t['next'].strip(),key+' incomplete')
        for x in [('issue',t['issue']),('work',norm(t['work']))]:
            require(x[1] and x not in seen,key+' duplicate issue/work')
            seen.add(x)
        valid_ref(t['branch'])
        require(t['branch'] not in branches|set(db['bases'])|{'main',LIVE},key+' duplicate or reserved branch')
        branches.add(t['branch'])
        require(t['base'] in db['bases'] and SHA.fullmatch(t['start']) and SHA.fullmatch(t['head']),key+' invalid SHA')
        if t['phase']=='ready':
            require(t['head']==t['start'],key+' new work must start at baseline')
        for target in t.get('impact',[]):safe(target)
        if t['phase']!='integrated':
            require(t['start']==db['bases'][t['base']],key+' stale start')
        if t['phase'] in {'review','checking','accepted','integrated'}:
            require(t['head']!=t['start'] and t['proof'].strip(),key+' missing delivery')
        if t['phase'] in {'accepted','integrated'}:
            require(t.get('tested')==t['head'] and t.get('qa') and t.get('tested_by')==t['reviewer'],key+' unverified SHA')
        if t['phase']=='integrated':
            require(SHA.fullmatch(t.get('merged','')),key+' missing integration revision')
        for dep,pin in t['needs'].items():
            require(dep in tasks and SHA.fullmatch(pin),key+' unknown dependency')
            if t['phase'] in ACTIVE:
                require(tasks[dep]['phase']=='integrated' and pin==tasks[dep].get('merged'),key+' missing integrated fix '+dep)
        for path in t['files']+t.get('targets',[]):
            p=safe(path)
            if t['phase'] in ACTIVE:
                for other,holder in locked.items():
                    require(holder==key or not overlap(p,other),key+' overlaps '+holder+' at '+path)
                locked[p]=key
    done=set()
    def visit(k,trail):
        require(k not in trail,'dependency cycle')
        if k not in done:
            for d in tasks[k]['needs']:visit(d,trail|{k})
            done.add(k)
    for k in tasks:visit(k,set())
    return locked

def git(*args):
    return subprocess.check_output(['git',*args],cwd=ROOT,text=True)

def observe(t):
    # Read only named refs. Never fetch sources or run code from a candidate.
    names=[t['base'],t['branch']]
    refs={line.split()[1][11:]:line.split()[0] for line in
          git('ls-remote','--heads','origin',*['refs/heads/'+b for b in names]).splitlines()}
    start,head=t['start'],t['head']
    require(refs.get(t['base'])==start,'remote baseline changed')
    require(refs.get(t['branch'],start if t['phase']=='ready' else None)==head,'remote head changed')
    for parent in [start,*t['needs'].values()]:
        git('merge-base','--is-ancestor',parent,head)
    changed=git('diff','--no-renames','--name-only','-z',start,head).strip('\0').split('\0') if start!=head else []
    return {'base':start,'head':head,'ancestors':[start,*t['needs'].values()],'paths':changed}

def match(t,e):
    require(t['start']==e['base'] and t['head']==e['head'],'ref drift')
    require(set([t['start'],*t['needs'].values()])<=set(e['ancestors']),'missing ancestor')
    require(bool(e['paths']) or t['head']==t['start'],'empty delivery')
    for p in e['paths']:
        safe(p)
        require(any(p==q or p.startswith(q+'/') for q in t['files']),'out of scope '+p)

def transition(db,key,actor,op,note,head=None,successor=None,evidence=None):
    new=copy.deepcopy(db)
    t=new['tasks'][key]
    phase=t['phase']
    require(actor in PEOPLE and note.strip(),'missing operator or handoff')
    rules={'claim':({'ready','paused'},'owner','working'),
           'pause':({'working'},'owner','paused'),
           'submit':({'working'},'owner','review'),
           'review':({'review'},'reviewer','checking'),
           'return':({'checking'},'reviewer','review'),
           'reject':({'checking'},'reviewer','paused'),
           'accept':({'checking'},'reviewer','accepted')}
    stages,role,target=rules[op]
    require(phase in stages and actor==t[role],'wrong stage or operator')
    if op in ('submit','pause'):
        require(head and SHA.fullmatch(head),'pin the pushed SHA')
        t['head']=head
        t['proof']=note
    else:require(not head,'cannot replace a pinned SHA')
    if successor:
        require(op=='pause' and successor in PEOPLE and successor!=t['reviewer'],'unsafe reassignment')
        t['owner']=successor
    if op=='accept':
        t.update(tested=t['head'],tested_by=actor,qa=note)
    validate(new)
    proof=evidence if evidence is not None else observe(t)
    previous=db['tasks'][key]['head']
    if head and head!=previous:
        if evidence is not None:
            require(previous in proof['ancestors'],'lost prior handoff')
        else:
            git('merge-base','--is-ancestor',previous,head)
    match(t,proof)
    t.update(phase=target,next=note)
    new['history'].append([key,actor,op,t['head'],note])
    validate(new)
    return new

def release(db,key,evidence):
    validate(db)
    t=db['tasks'][key]
    require(t['phase']=='accepted','independent review incomplete')
    for other,task in db['tasks'].items():
        if other!=key and task['phase'] in ACTIVE and any(
            overlap(norm(a),norm(b)) for a in t.get('impact',[]) for b in task.get('impact',[])):
            require(db['release'].get('impactReview',{}).get(other)==task['head'],'unreviewed shared target '+other)
    match(t,evidence)
    ticket=db['release']
    require(not ticket['hold'] and ticket.get('task')==key and ticket.get('head')==t['head']
            and ticket.get('production')==db['production']['sha'],'HOLD or wrong release target')
    require(all(ticket.get(k,'').strip() for k in ('producerApproval','personalDiff','rollback','build','regression','privacy')),'missing sign-off')
    return 'Recorded checks complete. The authorized original Sites operator must verify evidence. No deployment performed.'

def pages(db):
    validate(db)
    tasks=db['tasks']
    def cell(s):return str(s).replace('|','／').replace('\n',' ')
    def table(header,rows):
        return '| '+' | '.join(header)+' |\n|'+'---|'*len(header)+'\n'+''.join('| '+' | '.join(map(cell,r))+' |\n' for r in rows)
    def link(k,t):return f"[{k} · #{t['issue']}]({URL}/issues/{t['issue']})"
    def pin(s):return f"[`{s[:10]}`]({URL}/commit/{s})"
    def actor(t):
        return {'review':'待接验 / Pending / 未受領 · '+t['reviewer'],'checking':t['reviewer'],
                'integrated':'—','accepted':'制作人 / Producer / 制作責任者'}.get(t['phase'],t['owner'])
    def page(name,body):
        return '# 猛物語 '+db['production'].get('product','6.0')+' · '+name+'\n\n[总览 / Hub / 一覧](PROJECT_STATUS.md) · [协议 / Rules / 手順](AI_PROTOCOL.md) · [工单 / Tasks / 作業](TASK_BOARD.md)\n\n'+body.strip()+'\n\n*自动生成 / Generated / 自動生成 — TEAM_STATE.json · tools/team.py render*\n'
    out={}
    prod=db['production']
    out['PROJECT_STATUS.md']=page('联合研发 1.0 / Team hub / 共同開発',
       f"**Sites {prod['version']}** · `{prod['sha']}` · [发布回执 / Receipt / 記録]({prod['receipt']})\n\n"+
       ('**HOLD**' if db['release']['hold'] else '**Manual review**')+f" · [#14]({URL}/issues/14) · [发布 / Release / 公開](RELEASE_PLAN.md)\n\n"+
       table(['GitHub 基线 / Base / 基準','SHA'],[(b,pin(h)+' '+h) for b,h in db['bases'].items()])+
       '\n[路线 / Roadmap / 計画](ROADMAP.md) · [锁 / Reservations / 予約](FILE_LOCKS.md) · [接力 / Handoff / 引継ぎ](HANDOFF.md) · [问题 / Risks / 課題](BUG_TRACKER.md) · [留言 / Messages / 連絡]('+URL+'/blob/main/COMMUNICATION.md)\n\n'+
       ' · '.join(f"{p} **{sum(t['phase']==p for t in tasks.values())}**" for p in sorted(PHASES)))
    out['TASK_BOARD.md']=page('任务 / Tasks / 作業',table(['Issue','P','任务 / Task / 作業','阶段 / State / 状態','开发 / Dev','下一位 / Next / 次','SHA'],
        [(link(k,t),t['priority'],t['title'],t['phase'],t['owner'],actor(t),pin(t['head'])) for k,t in tasks.items()]))
    out['ROADMAP.md']=page('路线 / Roadmap / 計画',table(['P','Issue','下一步 / Next / 次','依赖 / Depends / 依存'],
        [(t['priority'],link(k,t),t['next'],', '.join(t['needs']) or '—') for k,t in sorted(tasks.items(),key=lambda a:a[1]['priority']) if t['phase']!='integrated']))
    out['FILE_LOCKS.md']=page('路径预留 / Reservations / 予約','审查期间保留原范围，只读复验。 / Review freezes scope. / 審査中は読取のみ。\n\n'+table(['Issue','阶段 / State','开发 / Dev','范围 / Paths / 範囲'],
        [(link(k,t),t['phase'],t['owner'],' · '.join('`'+p+'`' for p in t['files']+t.get('targets',[]))) for k,t in tasks.items() if t['phase'] in ACTIVE]))
    out['FILE_LOCKS.md']+='\n## 合入前复核 / Shared targets / 統合前確認\n\n'+table(
        ['Issue','可能影响 / Impact / 影響'],[(link(k,t),', '.join(t['impact'])) for k,t in tasks.items() if t.get('impact')])
    out['HANDOFF.md']=page('接力 / Handoff / 引継ぎ','\n\n'.join(
        f"## {link(k,t)} · {t['phase']}\n\n- {t['base']} @ `{t['start']}`\n- {t['branch']} @ `{t['head']}`\n- {t['proof']}\n- {actor(t)} → {t['next']}" for k,t in tasks.items()))
    out['BUG_TRACKER.md']=page('问题 / Risks / 課題',table(['Issue','风险 / Risk / 課題','阶段 / State','复核 / QA'],
        [(link(k,t),t['risk'],t['phase'],t['reviewer']) for k,t in tasks.items() if t.get('risk')]))
    out['RELEASE_PLAN.md']=page('发布 / Release / 公開',
       ('**HOLD**' if db['release']['hold'] else '**Manual review**')+' · '+db['release']['reason']+'\n\n'+
       table(['Issue','候选 / Candidate / 候補','回退 / Rollback / 復帰','QA SHA'],[(link(k,t),pin(t['head']),pin(t['start']),t.get('tested','—')) for k,t in tasks.items()])+
       '\n回退只撤销该包的代码，禁止回退数据。 / Code only. No data rewind. / コードのみ。データは戻さない。')
    if db.get('tracking'):
        tracking=table(['Issue / PR','任务 / Task','状态 / Status','下一步 / Next'],[(f"[#{t['issue']}]({URL}/issues/{t['issue']})",t['title'],t['state'],t['next']) for t in db['tracking']])
        out['TASK_BOARD.md']+='\n## 现行跟踪 / Current tracking\n\n'+tracking
        out['PROJECT_STATUS.md']+='\n## 现行跟踪 / Current tracking\n\n'+tracking
        out['FILE_LOCKS.md']+='\n当前无登记的旧任务写入锁；工作前核对现行 Issue/PR 与最新 head，不视为自动取得修改权。\n'
    if db.get('archive'):
        ar=db['archive']
        note=f"\n历史台账：[固定提交（{ar['count']} 个已关闭工单）]({URL}/blob/{ar['sha']}/TEAM_STATE.json)。{ar['note']}\n"
        for name in out:out[name]+=note
    if prod.get('rollback'):
        out['RELEASE_PLAN.md']+=f"\n线上 V31 代码回退点 V30：`{prod['rollback']}`。此处仅记录，非回退授权。\n"
    if db['history']:
        out['HANDOFF.md']+='\n## 最近交接 / Recent handoffs / 最近の引継ぎ\n\n'+table(
            ['ID','Actor','Action','SHA','Note'],db['history'][-20:])
    return out

def parse(path):
    def unique(pairs):
        require(len(dict(pairs))==len(pairs),'duplicate JSON key')
        return dict(pairs)
    return json.loads(path.read_text(encoding='utf8'),object_pairs_hook=unique)

def sync(db,write=False,root=ROOT):
    bundle=pages(db)
    if write:
        bundle[STATE]=json.dumps(db,indent=2,ensure_ascii=False)+'\n'
    for name,content in bundle.items():
        p=root/name
        if not write:
            require(p.read_text(encoding='utf8')==content,'stale view '+name)
        else:
            with tempfile.NamedTemporaryFile('w',encoding='utf8',dir=root,delete=False) as f:
                f.write(content)
            os.replace(f.name,p)

def guard():
    require(git('branch','--show-current').strip()==LIVE,'use coordination/live')
    line=git('ls-remote','--exit-code','--heads','origin','refs/heads/'+LIVE).split()
    require(line[0]==git('rev-parse','HEAD').strip(),'coordination HEAD moved, retry from fresh checkout')
    require(not git('status','--porcelain').strip(),'use a clean coordination checkout')

def main():
    p=argparse.ArgumentParser()
    p.add_argument('action',choices=['check','render','status','audit','release','claim','review','pause','return','submit','reject','accept'])
    p.add_argument('key',nargs='?')
    for option in ['actor','note','head','successor','observations']:
        p.add_argument('--'+option)
    a=p.parse_args()
    db=parse(ROOT/STATE)
    validate(db)
    if a.action=='render':
        sync(db,True)
        return
    sync(db)
    if a.action=='check':
        print('Ledger and all seven views consistent. Offline only.')
        return
    if a.action=='status':
        for key,t in db['tasks'].items():
            if not a.key or a.key==key:
                print(key,t['phase'],t['owner'],'→',t['reviewer'],t['head'],t['next'])
        return
    if a.action=='audit':
        captured=parse(Path(a.observations)) if a.observations else None
        for key,t in db['tasks'].items():
            if a.key and a.key!=key or t['phase']=='integrated':continue
            match(t,captured[key] if captured is not None else observe(t))
            print(key,'matched', 'snapshot only' if captured is not None else 'remote refs and local git')
        require(not a.key or a.key in db['tasks'],'unknown task')
        return
    guard()
    t=db['tasks'][a.key]
    if a.action=='release':
        print(release(db,a.key,observe(t)))
        return
    changed=transition(db,a.key,a.actor,a.action,a.note or '',a.head,a.successor)
    sync(changed,True)
    print('Local proposal only. Validate, commit, push without force, then reread the remote ledger before acting.')

if __name__=='__main__':
    try:main()
    except (ValueError,TypeError,KeyError,AttributeError,OSError,subprocess.CalledProcessError) as exc:
        print('STOP',exc,file=sys.stderr)
        sys.exit(1)

"""Compact the exact #72 overlay in a fresh staging area."""
from pathlib import Path
from hashlib import sha256
import json
import re
import gzip

HERE=Path(__file__).resolve().parent
APP=Path('sites-v23/app')
PIN='f5332bd760bbfb344e83a8dce7f0e443839201f3d6fd0a08af430a53ada34ec4'

def digest(p):
    return sha256(p.read_bytes()).hexdigest()

def once(text,old,new):
    if text.count(old)!=1:
        raise ValueError("Source drift: "+old[:45])
    return text.replace(old,new)

def change(page):
    # Keep every hook above the loading return. Cache the shared lists, not JSX.
    a=page.index(',tasks=all.filter(')
    b=page.index('\n',a)
    tasks,live=page[a+7:b].split(',live=')
    page=page[:a]+f'\nconst tasks=useMemo(()=>{tasks},[all,today])\nconst live=useMemo(()=>{live},[tasks])'+page[b:]
    for name,deps in [('agenda','live,today'),('calItems','tasks')]:
        line=next(s for s in page.splitlines() if s.startswith('const '+name+'='))
        value=line.split('=',1)[1].replace('delta(e.d)>=0','Date.parse(e.d)>=Date.parse(today)')
        page=once(page,line,'const '+name+'=useMemo(()=>'+value+',['+deps+'])')
    page=once(page,'planToday=dailyPlan(all,today),priorities=planToday.ids.map(at)',
        'planToday=useMemo(()=>dailyPlan(all,today),[all,today]),priorities=planToday.ids.map(at)\n'
        'const schedule=useMemo(()=>briefing(live,today,planToday.ids),[live,today,planToday])')
    page=once(page,'const counts=briefing(live,today,planToday.ids).counts','const counts=schedule.counts')
    week=next(s for s in page.splitlines() if 'const weekItems=' in s)
    page=once(page,week+'\n','')
    start=page.index('<Brief tasks=')
    end=page.index('</section></div>}',start)
    page=page[:start]+'<Brief data={schedule} today={today} l={l} title={title} open={t=>{Quick(false);open(t)}}/>'+page[end:]
    return once(page,'快速记录与七日预告','快速记录与近期安排')

def compact(dst):
    manifest=dst/'manifest.json'
    if digest(manifest)!=PIN:
        raise ValueError('Expected verified #72 manifest')
    m=json.loads(manifest.read_text())
    for name,pin in m['files'].items():
        if digest(dst/name)!=pin:
            raise ValueError('Input mismatch: '+name)
    app=dst/APP
    def size():
        raw=b''.join(p.read_bytes() for p in sorted(app.iterdir()) if p.name in ('brief.tsx','page.tsx','next-core.ts'))
        return len(raw),len(gzip.compress(raw,compresslevel=9,mtime=0))
    before=size()
    page=(app/'page.tsx').read_text()
    updated=change(page)
    for first,last in [('async function reverseLatest(', 'const [wide,Wide]'),('const uncertain=err===','const money=')]:
        if updated[updated.index(first):updated.index(last)]!=page[page.index(first):page.index(last)]:
            raise ValueError('Save guard changed')
    (app/'page.tsx').write_text(updated)
    (app/'brief.tsx').write_bytes((HERE/'brief.tsx').read_bytes())
    core=(app/'next-core.ts').read_text()
    core=core[:core.index('export function briefing(')]+(HERE/'briefing.txt').read_text()+core[core.index('export type Operation'):]
    (app/'next-core.ts').write_text(core)
    # The old assertion specifically required the second list. Test the replacement and its week coverage.
    test=dst/'tools/test_next.mjs'
    test.write_text(once(test.read_text(),r'  assert.match(page,/<Brief tasks=.*Quick\(false\);open\(t\).*weekItems.map/)',r'''  assert.match(page,/<Brief data=\{schedule\}.*Quick\(false\);open\(t\)/)
  assert.doesNotMatch(page,/weekItems|七日预告/)
  const soon=Array.from({length:7},(_,i)=>task(String(i),{date:"2032-03-0"+(i+1)}))
  assert.deepEqual(briefing(soon,today,[]).rows.map(r=>r.t.id),soon.map(t=>t.id))'''))
    # The seven-day buckets are unchanged. The fifth row is the new 8–30 day horizon.
    test.write_text(once(test.read_text(),'assert.deepEqual(r.rows.map(r=>r.t.id),["b","a","c","d"])',
        'assert.deepEqual(r.rows.filter(r=>r.bucket<4).map(r=>r.t.id),["b","a","c","d"])\n  assert.deepEqual(r.rows.map(r=>r.t.id),["b","a","c","d","e"])'))
    m['compact']=73
    for name in m['files']:
        m['files'][name]=digest(dst/name)
    manifest.write_text(json.dumps(m,indent=2)+'\n')
    print('App source and gzip bytes, three files combined:',before,'->',size(),flush=True)

"""Build a source-only overlay in a new directory. No installs, network or writes to input."""
from pathlib import Path
from hashlib import sha256
import argparse, json

HERE = Path(__file__).resolve().parent
APP = Path('sites-v23/app')
FEATURES = ('medals','polish','brief','batch','health','year','vehicle','mobile','island')
PINS = {
 'achievements.tsx':'9b5d70bc86e00d5dff0826d9958107ddab4d76399e8346aaa9429270526c6852',
 'achievement-logic.ts':'844d43491df4b28a55dcd9b8fdca836d9cfc71e71b2f115c203507ea0928878a',
 'garage.tsx':'3f2f1520b113876f51df0ee9321b51e8e51416a047b1f5321a29d979d51c75d1',
 'store.ts':'3a4e2a05b855dcc04a94fe73731ac555bac985aeeb28fd0f3bdf4fd2cd62346b',
 'vault.tsx':'e8c885e1d7a5a6b0c780502c6aba3982491ae1021466ea341b7ce758116c1c5c',
 'search-calendar.tsx':'af25514775a540603410c1c059a2c6df0924cf7728ccfa59e9c67f22fd863053',
 'page.tsx':'ee0a2b2433facdd458b58a9c02fdbca53d9214d7e21b7cbbf8c360ce86c5bee0',
 'globals.css':'183eaef760f5590d948d544f12875ae22beb056e0c740f61ab8d2ea0410823d9',
 'data.ts':'c549f64f372f1143352fdc220079c8ee9723925b96e303ce8ae0e44067b5253f',
 'modules-logic.ts':'f5dba0ad70449ae6736ad6efcf58c07b4e1c2a53849503eecb3cbdea3cca8329',
 'module-adapter.ts':'fcbd1fbe26da2ccf800e746c6801820a343284249991bf3ee6a8a810d9fd7a5e',
}

def digest(data):
    return sha256(data).hexdigest()

def build(src, dst, features):
    src, dst = src.resolve(), dst.resolve()
    if src == dst or src in dst.parents or dst.exists():
        raise ValueError('Choose a new output directory outside the source tree')
    if not features or set(features)-set(FEATURES):
        raise ValueError('Unknown or empty selection')
    for name,pin in PINS.items():
        if digest((src/APP/name).read_bytes()) != pin:
            raise ValueError('Baseline mismatch: '+name)
    page=(src/APP/'page.tsx').read_text()
    css=(src/APP/'globals.css').read_text()
    files={}
    imports=[]
    def replace(old,new):
        nonlocal page
        if page.count(old)!=1:
            raise ValueError('Missing or ambiguous anchor: '+old[:36])
        page=page.replace(old,new)
    def copy(*names):
        for name in names:
            path=Path('tools' if name.startswith('test_') else APP)/name
            if (src/path).exists():
                raise ValueError('Unexpected collision: '+str(path))
            files[path]=(HERE/name).read_bytes()
    def component(name,file):
        copy(file+'.tsx')
        imports.append('import {'+name+'} from "./'+file+'"')
    if set(features)&{'brief','batch','health','vehicle','year','mobile','island'}:
        copy('next-core.ts')
    if 'medals' in features:
        component('AchievementGallery','medals')
        copy('medal-logic.ts','test_medals.mjs')
        replace('<AchievementHall records=', '{panelData && <AchievementGallery data={gallery(all,paid,panelData.dates,today)} ja={ja} study={study}/>}<AchievementHall records=')
        imports.append('import {gallery} from "./medal-logic"')
    if 'polish' in features:
        copy('test_polish.mjs')
    if 'brief' in features:
        component('Brief','brief')
        imports.append('import {briefing} from "./next-core"')
        replace('function home(){','function home(){\n const counts=briefing(live,today,planToday.ids).counts')
        replace('<small>{priorities.length?', '<small>{l("逾期","超過")} {counts[0]} · {l("今天","今日")} {counts[1]} · {priorities.length?')
        replace('<h3>{l("未来七天', '<Brief tasks={live} today={today} plan={planToday.ids} l={l} title={title} open={t=>{Quick(false);open(t)}}/><h3>{l("未来七天')
    if 'batch' in features:
        component('Batch','batch')
        replace('l("确认完成","クリア確認")','l("批量操作","一括操作")')
        replace('report?l("任务结算","精算")','report?l("批量操作","一括操作")')
        old=next(line for line in page.splitlines() if line.startswith('{report&&<>{selected.map'))
        replace(old,'{report&&<Batch tasks={selected} today={today} title={title} l={l} reward={reward} blocked={busy||uncertain||offline||warn||err==="conflict"||selected.length!==pick.length} save={save}/>}')
    if 'health' in features:
        component('Health','health')
        replace('<Vault log=', '<Health log={log} day={backupDay} today={today} stale={warn||offline||uncertain} reset={check.reset} pending={check.pending} l={l}/><Vault log=')
    if 'year' in features:
        component('Trends','year')
        replace('<YearView log=', '<Trends done={done} events={journal} entries={car.entries} year={year} l={l}/><YearView log=')
    if 'vehicle' in features:
        component('Drive','vehicle')
        replace('service={<Service {...props}/>}','service={<><Drive all={all} entries={car.entries} today={today} l={l} parts={ja?partsJ:parts}/><Service {...props}/></>}')
    if 'mobile' in features:
        component('Mobile','mobile')
        css+=(HERE/'mobile.css').read_text()
        replace('{!view?home():','<Mobile l={l} show={!!view&&!search&&!edit&&!report&&!selected.length&&!undo&&!rewardFx}/>{!view?home():')
    if 'island' in features:
        component('RouteCard','route-card')
        copy('engine.mjs','passport.mjs','island.mjs','island.d.mts')
        replace('<Calendar {...props}/>', '<Calendar {...props}/>{panelData&&<RouteCard dates={panelData.dates} today={today} ja={ja} l={l}/>}')
    if 'polish' in features:
        css+=(HERE/'polish.css').read_text()
    if set(FEATURES)==set(features):
        copy("test_next.mjs")
    if imports:
        replace('import {historyIndices,historyPage}', '\n'.join(imports)+'\nimport {historyIndices,historyPage}')
        files[APP/'page.tsx']=page.encode()
    if 'mobile' in features or 'polish' in features:
        files[APP/'globals.css']=css.encode()
    dst.mkdir(parents=True,exist_ok=False)
    for path,data in files.items():
        (dst/path).parent.mkdir(parents=True,exist_ok=True)
        (dst/path).write_bytes(data)
    manifest={'base':'cf18a20d09ba0609e3a96aa3298d60eea3d5d5d7','features':sorted(features),
              'files':{str(p):digest(b) for p,b in files.items()}}
    (dst/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    return manifest

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('features',nargs='*',help=', '.join(FEATURES))
    args=parser.parse_args()
    build(args.source,args.output,args.features or FEATURES)

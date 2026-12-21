"""Create an optional #72 source overlay on the verified #71 full output."""
import json, re, argparse
from hashlib import sha256
from pathlib import Path

HERE=Path(__file__).resolve().parent
APP=Path("sites-v23/app")
FEATURES=("sky","cabinet","growth","drive","timeline","theme","map","week","fx","card")
PIN="3993ab1d6a7fe9a8b9302f76f40477f357a074461d3f7834b2e0d080dc65d46a"

def digest(data):
    return sha256(data).hexdigest()

def build(base,prior,out,enabled=FEATURES):
    base,prior,out=base.resolve(),prior.resolve(),out.resolve()
    if out.exists() or any(root in out.parents for root in [base,prior,HERE.parents[1]]):
        raise ValueError("Choose a fresh directory outside the checkouts")
    flags=set(enabled)
    if not flags or flags-set(FEATURES):
        raise ValueError("Invalid feature selection")
    data=(prior/"manifest.json").read_bytes()
    if digest(data)!=PIN:
        raise ValueError("Require full #71, never #70 alone")
    manifest=json.loads(data)
    files={}
    for path,expect in manifest["files"].items():
        content=(prior/path).read_bytes()
        if digest(content)!=expect:
            raise ValueError("Changed #71 input: "+path)
        files[Path(path)]=content
    def pristine(name,pin):
        content=(base/APP/name).read_bytes()
        if digest(content)!=pin:
            raise ValueError("Baseline mismatch: "+name)
        return content.decode()
    widgets=pristine("widgets.tsx","f042f4ba4be408c7d1488e4db5a4c5bb7f08cae6653dbbbd40893e8c71d477ce")
    album=pristine("collection.tsx","aba6ea30d59913df645b9085274b9270f769d8532e4070b402258ab6e62a1157")
    page=files[APP/"page.tsx"].decode()
    original=page
    css=files[APP/"globals.css"].decode()
    imports=[]
    def sub(text,old,new):
        if text.count(old)!=1:
            raise ValueError("Ambiguous anchor: "+old[:48])
        return text.replace(old,new)
    def add(name):
        key=APP/name
        if key in files or (base/key).exists():
            raise ValueError("Collision: "+name)
        files[key]=(HERE/name).read_bytes()
    def component(name,stem):
        add('visual-'+stem+'.tsx')
        imports.append('import {'+name+'} from "./visual-'+stem+'"')
    if flags & {"week","growth","map","sky","timeline","drive"}:
        add("visual-core.ts")
    if "sky" in flags:
        add("visual-sky.tsx")
        imports.append('import {paintWeather} from "./visual-core"')
        page=sub(page,'weather={skyFx}', 'weather={paintWeather(+today.slice(5,7),skyFx,code)}')
        page=sub(page,'季节 花瓣 雨 落叶 关闭","季節 花びら 雨 落ち葉 なし','季节 花瓣 雨 落叶 雪 关闭","季節 花びら 雨 落ち葉 雪 なし')
        page=sub(page,'v={opts.weather>=4?4:opts.weather} set={weather=>set({weather:weather===4?5:weather,sky:false})}', 'v={opts.weather} set={weather=>set({weather,sky:false})}')
        widgets='import {SkyLight} from "./visual-sky"\n'+widgets
        widgets=sub(widgets,'const fx=weather>=4?0:weather||[3,1,0,0][season]','const fx=weather>=5?0:weather||[3,1,0,4][season]')
        widgets=sub(widgets,'<div className="sky"/>','<div className="sky"/>{weather!==5&&<SkyLight phase={phase} fx={fx} season={season} motion={motion}/>}')
        widgets=sub(widgets,'{fx>0&&Array.from','{fx>0&&fx<4&&Array.from')
    if "theme" in flags:
        component("Palette","theme")
        page=sub(page,"const def={wear:7","const def={palette:0,wear:7")
        page=sub(page,'return <div onTouchCancel=', 'return <div className="vShell" data-palette={opts.palette} onTouchCancel=')
        page=sub(page,'<StartTour ja={ja}/>','<Palette v={opts.palette} onPick={palette=>set({palette})} l={l}/><StartTour ja={ja}/>')
    if "cabinet" in flags:
        component("UnlockNotice","unlock")
        medals=files[APP/'medals.tsx'].decode()
        medals=sub(medals,'data-earned={c.earned}>','''data-earned={c.earned} data-tier={c.tier}>
        <span className="vMetal">{["◆","◆◆","◆◆◆"][c.tier]} {[l("铜 · 普通","銅・通常"),l("银 · 稀有","銀・レア"),l("金 · 史诗","金・最高級")][c.tier]}</span>''')
        medals=sub(medals,'<p className="v61Next">','<progress aria-label={l("收藏进度","収集率")} value={count} max={cards.length}/><p className="v61Next">')
        files[APP/'medals.tsx']=medals.encode()
        page=sub(page,'const suit=outfit(','''const medalCount=useMemo(()=>panelData?gallery(all,paid,panelData.dates,today).count:0,[all,paid,panelData,today])
const suit=outfit(''')
        page=sub(page,'{toast&&<div className="toast">','<UnlockNotice count={medalCount} revision={log.length} local={undo?.rev===log.length} l={l}/>{toast&&<div className="toast">')
    if "growth" in flags:
        component("GrowthTrace","growth")
        page=sub(page,'function book(){','''function book(){
 const journalForGrowth=view===2?effective(log):[]
 const gradesBefore=view===2?[seed.find(t=>t.id==="r1-1")?.note||"",...journalForGrowth.filter(e=>e.task.id==="r1-1").map(e=>e.task.note)].at(-2)||"":""''')
        page=sub(page,'<Radar key=', '<Radar previous={gradesBefore} key=')
        page=sub(page,'<Growth {...props}/>','<GrowthTrace journal={journalForGrowth} today={today} previous={gradesBefore} current={at("r1-1").note} l={l} ja={ja}/><Growth {...props}/>')
        widgets='import {ratings} from "./visual-core"\n'+widgets
        widgets=sub(widgets,'Radar({l,grades,total,plan,commit}:{l:L,','Radar({l,grades,total,plan,commit,previous=""}:{previous?:string,l:L,')
        widgets=sub(widgets,'<polygon fill="#edba4d44"','{previous && ratings(previous).every(v=>v>0)&&<polygon fill="none" stroke="#95e2f3" strokeDasharray="4 3" strokeWidth="1.7" points={ratings(previous).map((v,i)=>xy(i,v*17)).join(" ")}/>}<polygon fill="#edba4d44"')
    if "drive" in flags:
        component("Instrument","drive")
        page=sub(page,'<Drive all=', '<Instrument car={car} l={l}/><Drive all=')
    if "map" in flags:
        add("visual-map.tsx")
        widgets='import {JapanTiles} from "./visual-map"\n'+widgets
        widgets=sub(widgets,'{regions.map((row,i)=>','<JapanTiles selected={set} choose={A} groups={regions} l={l}/>{regions.map((row,i)=>')
    if "week" in flags:
        component("WeekQuest","week")
        page=sub(page,'{panelData&&<RouteCard','<WeekQuest dates={panelData?.dates??[]} tasks={live} today={today} l={l} open={open} title={title}/>{panelData&&<RouteCard')
    if "fx" in flags:
        component("RewardPixels","fx")
        page=sub(page,'<Kitty index={4}/><strong>{rewardFx}', '<Kitty index={4}/>{opts.motion&&<RewardPixels grade={grade} level={rewardFx.startsWith("LEVEL UP")}/>}<strong>{rewardFx}')
    if "card" in flags:
        component("Postcard","postcard")
        add('visual-card.ts')
        page=sub(page,'<YearView log=', '<Postcard key={year+"-"+log.length+"-"+opts.lang} year={year} events={journal} done={done} ja={ja} l={l}/><YearView log=')
    if "timeline" in flags:
        album='import {memoryKind} from "./visual-core"\n'+album
        album=sub(album,' const sorted=events.filter(e=>!part||chapter(e.d)===part)', ''' const [month,Month]=useState(""),[kind,Kind]=useState("")
 const awards=new Set(journal.filter(e=>(e.award||0)>=200).map(e=>e.task.id))
 const options=Array.from(new Set(events.map(e=>e.d.slice(0,7)).filter(d=>/^\\d{4}-\\d{2}$/.test(d)))).sort().reverse()
 const sorted=events.filter(e=>(!part||chapter(e.d)===part)&&(!month||e.d.startsWith(month))&&(!kind||memoryKind(e.t,awards)===kind))''')
        album=sub(album,'<div className="timeline">{sorted.map','''<div className="vArchive">
 <select aria-label={l("年月","年月")} value={month} onChange={e=>Month(e.target.value)}>
 <option value="">{l("全部月份","すべての月")}</option>{options.map(d=><option key={d}>{d}</option>)}</select>
 <select aria-label={l("记录类型","記録の種類")} value={kind} onChange={e=>Kind(e.target.value)}>
 {["","photo","milestone","memo","task"].map((k,i)=><option value={k} key={k}>{l("全部 照片 里程碑 回忆 任务","すべて 写真 節目 思い出 任務").split(" ")[i]}</option>)}</select>
 <button className="add" onClick={()=>{Month("");Kind("");Part(0)}}>{l("重置","リセット")}</button></div>
 {!sorted.length&&<p role="status">{l("没有符合条件的记录","該当する記録はありません")}</p>}
 <div className="timeline">{sorted.map''')
        album=sub(album,'<span>{d.slice(8)}</span><div className="grow">','<span>{d.slice(8)}</span><div className="grow">{memoryKind(t,awards)==="milestone"&&<small className="vMark">◆ {l("里程碑","節目")}</small>}')
        album=sub(album,'<img loading="lazy" src={"/media?id="+t.next} className="album" alt=""/>','<img loading="lazy" src={"/media?id="+t.next} className="album" alt={l("回忆照片","思い出の写真")}/>')
        files[APP/'collection.tsx']=album.encode()
    if flags & {"sky","map","growth"}:
        files[APP/'widgets.tsx']=widgets.encode()
    if imports:
        page=sub(page,'import {historyIndices,historyPage}', '\n'.join(imports)+'\nimport {historyIndices,historyPage}')
    for first,last in [('async function reverseLatest(', 'const [wide,Wide]'),('const uncertain=err===','const money=')]:
        if page[page.index(first):page.index(last)]!=original[original.index(first):original.index(last)]:
            raise ValueError("Save guard changed")
    files[APP/'page.tsx']=page.encode()
    pieces=re.split(r'/\* @(\w+) \*/',(HERE/'visual.css').read_text())
    styles=''.join(block for name,block in zip(pieces[1::2],pieces[2::2]) if name in flags or name=="motion")
    marker="/* 6.1 · #69 · Quest hall, search and medals */"
    files[APP/'globals.css']=sub(css,marker,styles+'\n'+marker).encode()
    manifest["visual"]=sorted(flags)
    manifest["files"]={str(p):digest(b) for p,b in files.items()}
    out.mkdir(parents=True,exist_ok=False)
    for path,content in files.items():
        (out/path).parent.mkdir(parents=True,exist_ok=True)
        (out/path).write_bytes(content)
    (out/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    return manifest

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    for key in ("base","prior","output"):
        cli.add_argument(key,type=Path)
    cli.add_argument("switches",nargs="*",help=", ".join(FEATURES))
    a=cli.parse_args()
    build(a.base,a.prior,a.output,a.switches or FEATURES)

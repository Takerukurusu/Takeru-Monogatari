from pathlib import Path
from hashlib import sha256
import json
import shutil

HERE=Path(__file__).resolve().parent
APP=Path('sites-v23/app')
PIN='b87455b83690e0c80b0fbdf77792987bf8b447dc9aec5e57411cea0e4d91f094'

def digest(p):
    return sha256(p.read_bytes()).hexdigest()

def once(s,a,b):
    if s.count(a)!=1:
        raise ValueError("Unexpected anchor "+a[:40])
    return s.replace(a,b)

def apply_load(root):
    manifest=root/'manifest.json'
    if digest(manifest)!=PIN:
        raise ValueError("Expected verified #73")
    m=json.loads(manifest.read_text())
    for path,h in m["files"].items():
        if digest(root/path)!=h:
            raise ValueError(path)
    p=root/APP/'page.tsx'
    original=s=p.read_text()
    for feature,file in [('Chronicle','Chronicle'),('Garage','garage'),('Drive','vehicle'),
                         ('Instrument','visual-drive'),('Trends','year'),('Postcard','visual-postcard')]:
        s=once(s,'import {'+feature+'} from "./'+file+'"\n','')
    imports=['import {onDemand} from "./on-demand"','import type {ComponentProps} from "react"']
    for name,file in [('GaragePanel','garage-panel'),('AnnualPanel','annual-panel'),('Chronicle','Chronicle')]:
        imports.append('import type {'+name+' as '+name+'Type} from "./'+file+'"')
    for name,file in [('GaragePanel','garage-panel'),('AnnualPanel','annual-panel'),('Chronicle','Chronicle')]:
        imports.append('const '+name+'=onDemand<ComponentProps<typeof '+name+'Type>>(()=>import("./'+file+'").then(m=>m.'+name+'))')
    s=once(s,'const icons=[','\n'.join(imports)+'\nconst icons=[')
    s=once(s,'<Garage arrival=', '<GaragePanel car={car} today={today} parts={ja?partsJ:parts} arrival=')
    s=once(s,'service={<><Instrument car={car} l={l}/><Drive all={all} entries={car.entries} today={today} l={l} parts={ja?partsJ:parts}/><Service {...props}/></>}', 'service={<Service {...props}/>}')
    s=once(s,'<Trends done={done} events={journal} entries={car.entries} year={year} l={l}/><Postcard key={year+"-"+log.length+"-"+opts.lang} year={year} events={journal} done={done} ja={ja} l={l}/>',
           '<AnnualPanel done={done} events={journal} entries={car.entries} year={year} l={l} ja={ja} cardKey={year+"-"+log.length+"-"+opts.lang}/>')
    for first,last in [('function slot()', 'function add('),('async function reverseLatest(', 'const [wide,Wide]'),('const uncertain=err===','const money=')]:
        if s[s.index(first):s.index(last)]!=original[original.index(first):original.index(last)]:
            raise ValueError("Protected handler drift")
    p.write_text(s)
    m['files'][str(APP/'page.tsx')]=digest(p)
    for f in ['on-demand.tsx','garage-panel.tsx','annual-panel.tsx']:
        dst=root/APP/f
        if dst.exists(): raise ValueError(f)
        shutil.copyfile(HERE/f,dst)
        m['files'][str(APP/f)]=digest(dst)
    m['load']=74
    manifest.write_text(json.dumps(m,indent=2)+'\n')

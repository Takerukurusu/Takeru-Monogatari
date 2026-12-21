"""Create an optional page overlay from the exact full #70 output. Never edit inputs."""
from pathlib import Path
from hashlib import sha256
import sys

BEFORE="bc17cc8d481562c7545119c25b316a721ff82f49da805059095ebc3c09226715"
PAGE=Path("sites-v23/app/page.tsx")
OLD=""" if(a.length<log.length+changes.length)throw Error("network")
 const saved=restore(a),gain=saved.exp-exp
 Undo(a.length>log.length&&a.slice(log.length).every(e=>e.stamp===a[log.length].stamp)?{rev:a.length,source:log.length}:null)
 W(false);L(a);E(null);Y(false);P([]);lock.current=false
 if(opts.sound)tap(opts.volume,gain?750:410);const rank=Math.max(0,...a.slice(log.length).map(e=>e.award||0));Grade(rank)"""
NEW=""" // A POST reads the journal again after commit. The tail can include other devices.
 const end=log.length+changes.length
 const own=a.slice(log.length,end)
 if(!changes.length||own.length!==changes.length||own.some((e,i)=>
   e.snap||e.stamp!==own[0].stamp||(changes[i].id&&e.task.id!==changes[i].id)||
   (report&&(e.task.status!==changes[i].status||e.task.arch!==changes[i].arch||
     e.task.date!==changes[i].date||e.task.due!==changes[i].due))))throw Error("network")
 const extra=a.length>end
 const boundary=!log.length||log[log.length-1].stamp!==own[0].stamp
 const saved=restore(a),gain=saved.exp-exp
 Undo(!extra&&boundary?{rev:end,source:log.length}:null)
 W(false);L(a);E(null);Y(false);P([]);lock.current=false
 if(extra){
   FX("");Grade(0)
   T(l("保存后还有其他更新，请核对历史。","保存後に別の更新があります。履歴を確認してください。"))
   return
 }
 if(opts.sound)tap(opts.volume,gain?750:410);const rank=own.reduce((best,e)=>Math.max(best,e.award||0),0);Grade(rank)"""

def prepare(src,dst):
    src,dst=src.resolve(),dst.resolve()
    if dst.exists() or src in dst.parents:
        raise ValueError("New external directory required")
    raw=(src/PAGE).read_bytes()
    if sha256(raw).hexdigest()!=BEFORE:
        raise ValueError("Expected the exact full #70 source overlay")
    text=raw.decode()
    changes=[
        (OLD,NEW),
        ('saving.current=true;A(true);H("");lock.current=true','saving.current=true;Undo(null);A(true);H("");lock.current=true'),
        ('if(a.length<=log.length)throw Error("network")\n L(a);FX("");T(l("已撤销本次操作","取り消しました"))',
         '''const receipt=a[log.length]
 if(!receipt?.snap||receipt.task.section!==14||receipt.task.id!=="restore-"+(log.length+1))throw Error("network")
 L(a);FX("");T(a.length===log.length+1?l("已撤销本次操作","取り消しました"):l("撤销后还有其他更新，请核对历史。","取消後に別の更新があります。履歴を確認してください。"))''')
    ]
    for old,new in changes:
        if text.count(old)!=1:
            raise ValueError("Source anchor mismatch")
        text=text.replace(old,new)
    output=text.encode()
    (dst/PAGE.parent).mkdir(parents=True,exist_ok=False)
    (dst/PAGE).write_bytes(output)
    return sha256(output).hexdigest()

if __name__=="__main__":
    print(prepare(Path(sys.argv[1]),Path(sys.argv[2])))

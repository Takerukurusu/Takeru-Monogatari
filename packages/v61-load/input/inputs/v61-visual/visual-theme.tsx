import type {L} from "./language"

export function Palette({v,onPick,l}:{v:number,onPick:(n:number)=>void,l:L}){
 const names=l("经典深蓝金 樱花 北海道雪夜 复古像素","紺と金 桜 北海道の雪夜 レトロドット").split(" ")
 return <section><h3>{l("界面主题","画面テーマ")}</h3>
   <div className="vThemes">{names.map((name,i)=>
    <button type="button" key={i} data-palette={i} aria-pressed={v===i} onClick={()=>onPick(i)}>
      <span aria-hidden="true">◆ ━━━ ✦</span>{name}{v===i?" ✓":""}
    </button>)}</div>
   <small>{l("仅记在此设备，与首页时段和天气分别设置。","この端末のみ。時間帯と天候は別に設定できます。")}</small>
 </section>
}

import {cnPrefs,prefs,type L} from "./language"
import {tiles,seals} from "./visual-core"

export function JapanTiles({selected,choose,groups,l}:{selected:number[],choose:(ids:number[])=>void,groups:number[][],l:L}){
 const regions=l("北海道 东北 关东 中部 近畿 中国 四国 九州和冲绳","北海道 東北 関東 中部 近畿 中国 四国 九州・沖縄").split(" ")
 const marks=seals(groups,selected)
 return <div className="vAtlas">
   <div className="between"><b>{l("八地区旅印","八地方の旅印")} · {marks.filter(m=>m.got===m.total).length}/8</b>
   <small>{l("示意图 · 勾选后预览","模式図・選択プレビュー")}</small></div>
   <div className="vIsles">
    {tiles.map(([x,y],i)=>{
      const visited=selected.includes(i)
      const name=l(cnPrefs[i],prefs[i])
      return <button type="button" key={i} title={name} aria-label={name} aria-pressed={visited}
       style={{gridColumn:x,gridRow:y}} onClick={()=>choose(visited?selected.filter(v=>v!==i):[...selected,i])}>
       {visited?"✓":""}{name.slice(0,2)}</button>
    })}
    <div className="vCompass" aria-hidden="true">N<br/>✧<br/><small>日本<br/>JAPAN</small></div>
   </div>
   <div className="vSeals">{marks.map(({got,total},i)=><span key={i} data-lit={got===total}>
      {got===total?"◆ ":"◇ "}{regions[i]} {got}/{total}</span>)}</div>
   <small>{l("地区全部到访后集章。与下方清单同步，按原按钮保存。","地方を全て訪れると押印。下の一覧と連動し、保存ボタンで確定。")}</small>
 </div>
}

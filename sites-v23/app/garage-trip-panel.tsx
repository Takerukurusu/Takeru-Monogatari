import {useState} from "react"
import {ChevronDown, Route} from "lucide-react"
import type {L} from "./language"
import {limits, planTrip, tripDefaults, tripNumber, type TripFields} from "./garage-trip"
import css from "./garage-trip.module.css"

type Props={l:L; logs:Parameters<typeof tripDefaults>[0]; remaining:number|null}
const fmt=(value:number)=>value.toLocaleString("ja-JP",{maximumFractionDigits:2})

export function GarageTrip({l,logs,remaining}:Props){
  const defaults=tripDefaults(logs)
  const [round,setRound]=useState(false)
  const [edits,setEdits]=useState<Partial<TripFields>>({})
  const fields={km:"",budget:"",rate:defaults.rate,price:defaults.price,...edits}
  const plan=planTrip(fields,round,remaining)
  function field(key:keyof TripFields,label:string,placeholder:string){
    const value=fields[key]
    const invalid=!!value && tripNumber(value,key)===null
    return <label>{label}
      <input inputMode={key==="budget"?"numeric":"decimal"} autoComplete="off"
        placeholder={placeholder} value={value} aria-invalid={invalid} aria-describedby={invalid ? "trip-" + key + "-warn" : undefined}
        onChange={event=>setEdits({...edits,[key]:event.target.value})}/>
      {invalid && <span id={"trip-" + key + "-warn"} className={css.warn}>{key==="budget"?l("正整数","正の整数"):l("正数，最多两位小数","正の数・小数2桁まで")} ≤ {limits[key]}</span>}
    </label>
  }
  const warning=plan.after!==null && plan.after<=0
  return <details className={css.trip}>
    <summary><Route/>{l("出行试算","ツーリング試算")}<ChevronDown/></summary>
    <div className={css.body}>
      <div className={css.switches} role="group" aria-label={l("行程类型","行程")}>
        {[l("单程","片道"),l("往返","往復")].map((name,i)=>
          <button type="button" key={i} aria-pressed={round===(i===1)}
            onClick={()=>setRound(i===1)}>{name}</button>)}
      </div>
      <div className={css.grid}>
        {field("km",l("单程距离","片道距離")+" · km",l("例如 60","例 60"))}
        {field("budget",l("油费预算","燃料費予算")+" · ¥",l("选填","任意"))}
        {field("rate",l("燃效","燃費")+" · km/L",l("手动输入","手入力"))}
        {field("price",l("油价","ガソリン価格")+" · ¥/L",l("手动输入","手入力"))}
      </div>
      <div className={css.source}>
        {edits.rate===undefined && defaults.rate && l("燃效取最近 "+defaults.intervals+" 段相邻满箱的总里程 ÷ 总用油。","直近"+defaults.intervals+"区間の満タン給油から燃費を算出。")}
        {edits.price===undefined && defaults.price && l("油价取最近有金额的加油记录。","単価は直近の金額付き給油記録から算出。")}
        {l("仅供估算，不会记账。","概算のみ。記録には残りません。")}
      </div>
      <div className={css.result} aria-live="polite" aria-atomic="true">
        <div className={css.total}><span>{l("预计油费","燃料費の目安")}</span>
          <strong>{plan.yen===null?"—":"¥"+fmt(plan.yen)}</strong></div>
        {plan.km!==null && <div>{l("全程","全行程")} {fmt(plan.km)} km
          {plan.litres!==null && <> · {plan.litres<0.01?"< 0.01":plan.litres.toFixed(2)} L</>}</div>}
        {plan.reach!==null && <div>{l("预算内单程最多","予算内の片道上限")} {fmt(plan.reach)} km</div>}
        {plan.balance!==null && <div className={plan.balance<0?css.warn:undefined}>
          {plan.balance<0?l("超出预算","予算超過"):l("预算结余","予算残額")} ¥{fmt(Math.abs(plan.balance))}</div>}
        {plan.after!==null && <div className={warning?css.warn:undefined}>
          {remaining!==null && remaining<=0 ? l("已到换油里程","オイル交換時期です") :
            plan.after===0 ? l("行程结束时到换油里程","到着時にオイル交換時期です") :
            (warning?l("行程结束时超过换油里程 ","到着時の交換距離超過分 "):l("行程结束后距换油还剩 ","到着後のオイル交換まで "))+fmt(Math.abs(plan.after))+" km"}
        </div>}
        {plan.yen===null && <div>{l("填好单程距离、燃效和油价即可估算油费。","片道距離・燃費・単価で燃料費を試算できます。")}</div>}
      </div>
      <button type="button" className={css.reset} onClick={()=>{setEdits({});setRound(false)}}>
        {l("重置试算","試算をリセット")}</button>
    </div>
  </details>
}

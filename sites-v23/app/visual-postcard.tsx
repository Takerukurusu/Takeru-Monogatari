"use client"
import SiteImage from "next/image"
import {useEffect,useRef,useState} from "react"
import type {L} from "./language"
import {paint,summary} from "./visual-card"
import {months} from "./next-core"
import {tokyo,type EventRow,type Task} from "./data"

export function Postcard({done,events,year,ja,l}:{done:Task[],events:EventRow[],year:number,ja:boolean,l:L}){
 const [preview,setPreview]=useState("")
 const [failed,fail]=useState(false)
 // Preview replaces the generate button (and vice versa), so move focus
 // explicitly or keyboard/screen-reader users lose their place to <body>
 // (same pattern as share-card).
 const saveRef=useRef<HTMLAnchorElement|null>(null)
 const generateRef=useRef<HTMLButtonElement|null>(null)
 const restoreFocus=useRef(false)
 useEffect(()=>{if(preview)saveRef.current?.focus()
  else if(restoreFocus.current){restoreFocus.current=false;generateRef.current?.focus()}},[preview])
 function draw(){
   try{
     const canvas=document.createElement("canvas")
     canvas.width=1080;canvas.height=1350
     const c=canvas.getContext("2d")
     if(!c)throw Error("canvas")
     const totals=months([],events,[],year,tokyo).map(m=>m.exp)
     paint(c,summary(year,done.map(t=>t.date),totals),ja)
     const url=canvas.toDataURL("image/png")
     if(!url.startsWith("data:image/png"))throw Error("png")
     setPreview(url);fail(false)
   }catch{fail(true)}
 }
 // 6.5 annual review (item 7): the card already holds aggregates only
 // (visual-card summary: counts/EXP/monthly, no amounts or record
 // strings), so sharing reuses the preview PNG as-is. Explicit tap
 // only; unsupported browsers keep the download link below.
 async function share(){
   if(!preview)return
   try{
     const blob=await(await fetch(preview)).blob()
     const file=new File([blob],"Takeru-"+year+".png",{type:"image/png"})
     if(navigator.canShare?.({files:[file]}))
       await navigator.share({files:[file],title:"猛物語 "+year})
   }catch{/* user cancelled or unsupported: preview download remains */}
 }
 return <section className="vPost">
   <h3>{l("年度纪念卡","年間記念カード")} · {year}</h3>
   <small>{l("仅包含年度汇总和原创风景。在本机生成，预览后可保存。","年間集計と風景のみ。端末内で作成し、確認後に保存できます。")}</small>
   {preview?<><SiteImage unoptimized width={1080} height={1350} loading="eager" style={{height:"auto"}} className="vPreview" src={preview} alt={l("纪念卡预览","記念カードのプレビュー")}/>
    <a ref={saveRef} href={preview} download={"Takeru-"+year+".png"}>{l("保存图片","画像を保存")} · PNG</a>
    <button type="button" className="line" onClick={share}>{l("分享","シェア")}</button>
    <button type="button" className="line" onClick={()=>{restoreFocus.current=true;setPreview("")}}>{l("关闭预览","プレビューを閉じる")}</button></>:
    <button ref={generateRef} type="button" className="add" onClick={draw}>{l("生成纪念卡","カードを作成")}</button>}
   {failed&&<p role="alert">{l("无法生成图片，请稍后重试","画像の作成に失敗しました。再試行してください")}</p>}
 </section>
}

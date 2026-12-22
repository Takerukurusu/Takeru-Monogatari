export function RewardPixels({grade,level}:{grade:number,level:boolean}){
 return <div className="vBurst" aria-hidden="true" data-grade={grade>=2000?"ss":grade>=500?"s":level?"up":"normal"}>
  {Array.from({length:grade>=500?24:12},(_,i)=><span key={i}
   style={{transform:"rotate("+(i*137.5)+"deg)"}}><i style={{animationDelay:i%5*.067+"s"}}/></span>)}
 </div>
}

"use client"
// Error boundary: keeps a render failure from blanking the whole app.
// Save data is never touched here; retry only re-renders.
export default function ErrorPage({reset}:{error:Error,reset:()=>void}){
 return <main className="deck"><section role="alert"><h3>猛物語 6.0</h3>
 <p>页面暂时无法显示，存档不受影响。 / ページを表示できません。セーブデータに影響はありません。</p>
 <button className="gold" onClick={()=>reset()}>重试 / 再試行</button></section></main>
}

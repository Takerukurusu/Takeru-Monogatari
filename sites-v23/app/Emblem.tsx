import {useId} from "react"
const glyphs:Record<number,string[]>={
0:["M1 12h2v-2h2V8h2V6h2V4h2V2h4v2h2v2h2v2h2v2h2v2h2v2h-4v10H5V14H1z","M8 12h2v-2h2V8h2v2h2v2h2v10h-3v-7h-4v7H8z","M3 12h2v-2h2V8h2V6h2V4h2v2h-2v2H9v2H7v2H5v2H3z"],
1:["M2 2h5v2h2v2h2v2h2v2h2v2h2v2h2v2h-3v3h-2v-2h-2v-2h-2v-2H8v-2H6V9H4V7H2zM13 20h2v-2h2v-2h2v-2h2v-2h2v4h-2v3h2v2h2v3h-4v-2h-2v-2h-2v2h-4z","M4 4h2v2h2v2h2v2h2v2h2v2h-2v-2h-2v-2H8V8H6V6H4z","M2 2h5v1H3v4H2zM15 18h2v-2h2v-2h2v1h-1v2h-2v2h-3z"],
2:["M9 2h8v2h2v3h1v5h-2v3h-2v1h3v2h3v2h2v4H2v-4h2v-2h3v-2h3v-1H8v-3H6V7h1V4h2z","M8 9h2V7h4V5h2v3h2v4h-2v2h-6v-2H8zM8 17h2v2h2v2h2v-2h2v-2h2v3h-2v2h-6v-2H8z","M9 3h6v1H9v2H8V4h1zM4 20h3v1H4z"],
3:["M2 7h3V5h5V3h5V1h5v6h3v5h2v8h-2v3H3v-2H1V8h1z","M4 9h17v2h-6v2h-2v5h2v2h6v1H4zM16 13h7v5h-7zM11 7V6h4V4h3v3z","M3 8h18v1H3zM17 14h2v3h-2zM2 9h1v11H2z"],
4:["M6 2h14v2h5v6h-2v3h-3v2h-3v2h-2v3h4v2h2v2H5v-2h2v-2h4v-3H9v-2H6v-2H3v-3H1V4h5z","M3 6h3v5H5V9H3zM20 6h3v3h-2v2h-1zM12 5h2v2h3v2h-2v3h-4V9H9V7h3zM8 21h10v1H8z","M6 2h14v2H6zM7 5h2v7H7zM6 22h7v1H6z"],
5:["M5 2h17v21H5v-1H3V4h2z","M7 4h13v13H7zM5 19h15v2H5z","M12 3h5v10h-1v-1h-1v-1h-1v1h-1v1h-1zM4 5h1v11H4z"],
6:["M1 13h3v-2h6v2h3v3h2v-3h2V9h-2V7h-3V5h6v2h2V4h3v5h-2v3h2v2h2v7h-2v2h-6v-2h-2v-2H9v2H7v2H3v-2H1v-6h1zM2 8h9v2H2z","M3 16h4v4H3zM18 16h5v4h-5z","M3 12h6v1H3zM18 14h5v1h-5zM20 5h2v2h-2z"],
8:["M9 2h8v2h4v3h2v4h1v5h-2v4h-3v2h-3v2H9v-2H6v-2H4v-3h3v2h3v2h6v-2h3v-3h2v-6h-2V7h-3V5h-6v2H7v3h3v2H1V4h2v3h2V5h4zM12 8h2v5h3v2h-5z"],
9:["M8 5h5V4h5V3h5v17h-2v2h-6v-5h2v-2h4V8h-5v1h-6v12H8v2H2v-5h2v-2h4z"],
10:["M8 3h8v2h2v6h-2v2H8v-2H6V5h2zM6 15h12v2h3v6H3v-6h3zM20 6h3v2h2v5h-5zM22 15h3v7h-2v-6h-1z"],
11:["M9 2h8v2h4v3h2v3h2v6h-2v4h-3v2h-4v2H9v-2H6v-2H3v-4H1v-6h2V7h2V4h4z","M10 5h6v2h4v3h2v6h-2v3h-4v2h-6v-2H6v-3H4v-6h2V7h4z","M8 18v-3h2v-4h3V9h3V7h2v4h-2v4h-3v2h-3v2H8z"],
12:["M3 5h4V2h2v3h8V2h2v3h4v18H3z","M5 10h16v11H5z","M7 12h3v3H7zM12 12h3v3h-3zM17 12h2v3h-2zM7 17h3v2H7zM12 17h3v2h-3z"],
13:["M3 2h17v2h2v2h2v18H2V2z","M6 3h12v7H6zM6 14h14v9H6z","M14 4h2v5h-2zM8 16h10v2H8zM8 20h7v1H8z"],
14:["M1 4h9v1h2v1h2V5h2V4h9v17H15v2h-4v-2H1z","M3 6h6v1h2v12H3zM15 7h2V6h6v13h-8z","M4 9h5v1H4zM4 12h5v1H4zM17 9h5v1h-5zM17 12h5v1h-5z"]
}
export function Emblem({i}:{i:number}){
 const id="stamp"+useId().replace(/[^a-zA-Z0-9]/g,"")
 const parts=glyphs[i]
 const art=parts.map((d,k)=><path key={k} d={d} fill={["url(#"+id+")","#102342","#fff3be"][k]}/>)
 return <svg aria-hidden className="stamp" viewBox="0 0 26 26" shapeRendering="crispEdges"><defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#fff3c0"/><stop offset=".46" stopColor="#e6bd62"/><stop offset="1" stopColor="#aa7432"/></linearGradient></defs>{i===1&&<g transform="translate(26 0) scale(-1 1)">{art}</g>}{art}</svg>
}

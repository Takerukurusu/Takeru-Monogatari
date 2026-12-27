import type { CSSProperties } from "react";
import pixels from "./hud-icon-pixels.json";

/** Original 16x16 utility HUD pixel art. Candidate for review, not deployed. */
export type HudIconName = keyof typeof pixels;
const paths = Object.fromEntries(Object.entries(pixels).map(([id,{rows}]) => {
  const shades = {g:[],s:[]} as Record<"g"|"s",string[]>;
  rows.forEach((row,y) => {
    let x=0;
    while(x<row.length) {
      const shade = row[x];
      let end=x+1;
      while(end<row.length&&row[end]===shade)end++;
      if(shade==="g"||shade==="s")
        shades[shade].push(`M${x} ${y}h${end-x}v1H${x}z`);
      x=end;
    }
  });
  return [id,[shades.g.join(""),shades.s.join("")] as const];
})) as Record<HudIconName,readonly [string,string]>;

/** Keep accessible names on the original button/text; these art-only icons never add focus. */
export function HudIcon({name,className="",size,style}:{
  name:HudIconName;
  className?:string;
  size?:number;
  style?:CSSProperties;
}){
  const [body,accent]=paths[name];
  return <svg xmlns="http://www.w3.org/2000/svg" className={"mouHudIcon"+(className?" "+className:"")}
      viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" focusable="false"
      fill="currentColor" stroke="none" width={size} height={size} style={size?{...style,width:size,height:size}:style}>
    <path d={body}/>
    {accent&&<path d={accent} opacity=".72"/>}
  </svg>;
}

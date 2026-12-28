// 拾音 · 6.7 artwork candidate. Native 941×1672 original coordinates.
// Existing lit shop windows only; no new lamps, architecture, opening-hours claim or bitmap.
import {matrixForGrade,type Grade} from "./scene-climate"
const SOURCE="/narita-scenes/soyora-narita-newtown-v1.webp"
const HIGASHI_SOURCE="/narita-scenes/higashi-narita-entrance-v1.webp"
type Pane=readonly [number,number,number,number]
// Rectangles avoid the dark mullions, signs, walls and foreground.
// Based on visual inspection of the actual approved scene at original resolution.
export const SOYORA_LIT_PANES:readonly Pane[]=[
 // Upper shop windows, split along the painted horizontal frame.
 [278,940,34,23],[320,940,32,23],[278,970,34,12],[320,970,32,12],
 [392,940,32,23],[435,940,32,23],[475,940,30,23],[516,940,35,23],
 [392,970,32,12],[435,970,32,12],[475,970,30,12],[516,970,35,12],
 [592,939,34,24],[635,939,29,24],[592,970,34,12],[635,970,29,12],
 // Only the already illuminated entrance transoms, not door frames, signs, plants or people.
 [280,1071,16,16],[306,1071,51,16],[374,1071,50,16],[436,1071,33,16],
 [483,1071,48,16],[554,1071,24,16],[587,1071,36,16],[637,1071,20,16]
]
// Actual warm tube-light interiors, clipped inside their existing fixtures.
// Canopy, stairwell, and existing reflected interior lamps; never the station sign.
export const HIGASHI_LIT_PANES:readonly Pane[]=[
 [414,541,116,9],[414,625,94,8],[418,681,77,7],
 [464,948,51,7],[450,967,47,6],[437,987,45,5],
 [403,1038,28,6],[438,1038,29,6],
 [304,951,26,5],[307,977,22,5],[607,950,30,5],[613,1008,11,6],
]
const exactHigashi=(id:string,source:string)=>id==="higashi-narita-entrance"&&source.split("?")[0]===HIGASHI_SOURCE
export function sceneWindowLight(id:string,source:string,time:Grade|null){
 const panes=id==="soyora-narita-newtown"&&source.split("?")[0]===SOURCE?SOYORA_LIT_PANES:exactHigashi(id,source)?HIGASHI_LIT_PANES:null
 if(!panes||!time)return null
 // Only the exact approved daylight painting, at dusk or night. Keep the prevailing
 // color of the existing light and restore part of its luminance after scene grading.
 if(time.scale[0]>=.95||time.scale[1]>=.85)return null
 const night=time.scale[0]<.6
 const grade:Grade={scale:night?[.72,.68,.67]:[.97,.88,.82],bias:night?[.026,.016,.008]:[.018,.008,.004]}
 return {panes,matrix:matrixForGrade(grade),opacity:night?.55:.28}
}


// Preserve the original clouds, only darken the unobstructed sky above the
// station canopy and the two open right-side gaps. Coordinates are native art;
// no new sky bitmap, star/sun/moon, or invented architecture.
export const HIGASHI_SKY_PATH="M0 0H941V400H0Z M871 613L941 557V681H871Z M770 680L811 648V680Z"
export function sceneLocalNightSky(id:string,source:string,time:Grade|null){
 if(!exactHigashi(id,source)||!time||time.scale[0]>=.6)return null
 const grade:Grade={scale:[.27,.35,.54],bias:[.005,.012,.026]}
 return {path:HIGASHI_SKY_PATH,matrix:matrixForGrade(grade),opacity:.82}
}

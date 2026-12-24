import assert from "node:assert"
import {readFileSync} from "node:fs"
let n=0;const ok=(c,m)=>{assert(c,m);n++}
// Static wiring checks for the 6.5 annual-review share button.
// The card image itself is painted from visual-card summary()
// aggregates only; this test pins that sharing cannot widen that.
const src=readFileSync(new URL("../sites-v23/app/visual-postcard.tsx",import.meta.url),"utf8")
ok(src.includes("navigator.canShare?.({files:[file]})"),"canShare guard before share")
ok(src.includes('navigator.share({files:[file],title:"猛物語 "+year})'),"share payload is file + year title only")
ok(src.includes("if(!preview)return"),"no share without a generated preview")
ok(!/cost|amount|note|¥/.test(src.split("async function share")[1]||""),"share path carries no amount/note fields")
ok(src.includes('download={"Takeru-"+year+".png"}'),"download fallback retained")
ok(src.indexOf("onClick={share}")>src.indexOf("{preview?"),"share button only in preview branch")
ok((src.match(/navigator\.share/g)||[]).length===1,"exactly one share call site")
console.log(`annual-postcard-share ${n}/${n} PASS`)

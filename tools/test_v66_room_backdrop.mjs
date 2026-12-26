import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const source=n=>readFileSync(new URL("../sites-v23/app/"+n,import.meta.url),"utf8")
test("room background uses shared bounded decoder; previous successful image remains while next is pending",()=>{
 const hook=source("room-backdrop-hook.ts"),layer=source("room-art-layer.tsx")
 assert.match(hook,/createArtRetryCoordinator/)
 assert.match(hook,/img\.decode\(\)/)
 assert.match(hook,/ready\[url\]!==undefined\?\{url,attempt:s\.ready\[url\]\}:s\.last/)
 assert.match(hook,/desired\.current===url\?\{url,attempt\}:s\.last/)
 assert.match(layer,/const background=backdrop\.picture\.url,night=background===art\.night/)
 assert.match(layer,/src=\{backdrop\.src\}/)
 assert.doesNotMatch(layer,/\[failed,Fail\]/)
})
test("online/foreground and user retry recover without recurring network activity or data writes",()=>{
 const hook=source("room-backdrop-hook.ts"),layer=source("room-art-layer.tsx")
 assert.match(hook,/resetFailed\(\[requested\]\)/)
 assert.match(hook,/addEventListener\("online"/);assert.match(hook,/removeEventListener\("online"/)
 assert.match(hook,/if\(!document.hidden\)retry\(\)/);assert.match(hook,/removeEventListener\("visibilitychange"/)
 assert.match(hook,/coordinator\.current\?\.dispose\(\)/);assert.match(hook,/activeSrc\.current!==failedSrc/)
 assert.match(layer,/onClick=\{backdrop\.retry\}/)
 assert.match(layer,/if\(!backdrop\.picture\|\|!backdrop\.src\)return status/)
 assert.doesNotMatch(hook,/fetch\(|localStorage|sessionStorage|setInterval|\bsave\(/)
})

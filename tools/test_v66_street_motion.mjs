import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const street=readFileSync(new URL("../sites-v23/app/Street.tsx",import.meta.url),"utf8")
test("street honours the live OS preference without overwriting app settings",()=>{
 assert.match(street,/motion:requestedMotion/)
 assert.match(street,/useSyncExternalStore\(subscribeStreetReducedMotion,\(\)=>window.matchMedia\(reducedMotionQuery\).matches,\(\)=>false\)/)
 assert.match(street,/const motion=requestedMotion&&!reduced/)
 assert.match(street,/query.addEventListener\("change",change\)/)
 assert.match(street,/query.removeEventListener\("change",change\)/)
})
test("all animated navigation exits share a once-per-departure latch",()=>{
 assert.match(street,/if\(navigationSent.current\)return\s+navigationSent.current=true/)
 assert.match(street,/if\(!motion\)return profile\(true\)\s+navigationSent.current=false/)
 assert.match(street,/if\(ride===3\)\{finishRide\(space%2\?"left":"right"\);return\}/)
 assert.match(street,/Loading\(false\);finishRide\(\)\}\},4000\)/)
 assert.match(street,/return\(\)=>\{alive=false;clearTimeout\(limit\);clearTimeout\(optionalTimer\)\}/)
 assert.match(street,/if\(!motion\)\{clock.current.key="";if\(\(ride\|\|loading\)&&\(hidden\|\|paused\)\)return/)
 assert.match(street,/R\(0\);Loading\(false\);BoardReady\(false\);DecodedRig\(null\);finishRide\(\)/)
})

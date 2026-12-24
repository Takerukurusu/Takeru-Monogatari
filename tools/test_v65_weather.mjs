import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {weatherEffect,parseWeather,sceneEffect,seasonFor,fetchNaritaWeather,NARITA_WEATHER_URL,WEATHER_MAX_AGE_MS} from "../sites-v23/app/weather-logic.ts"
const now=Date.parse("2026-12-24T00:00:00Z"),time=now/1000
test("WMO categories are exact, including cloud/fog, freezing rain, snow and thunderstorms",()=>{
 for(const code of [0,1])assert.equal(weatherEffect(code),7)
 for(const code of [2,3,45,48])assert.equal(weatherEffect(code),6)
 for(const code of [51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99])assert.equal(weatherEffect(code),2)
 for(const code of [71,73,75,77,85,86])assert.equal(weatherEffect(code),4)
 for(const code of [4,44,52,70,79,90,100,-1,"0",null,NaN])assert.equal(weatherEffect(code),null)
})
test("time is mandatory and stale/future/invalid readings fail closed",()=>{
 assert.deepEqual(parseWeather({code:61,time},now),{code:61,time})
 for(const raw of [null,{}, {code:1}, {code:1,time:"2026-12-24"}, {code:7,time}, {code:1,time:time+901},{code:1,time:time-WEATHER_MAX_AGE_MS/1000-1}])assert.equal(parseWeather(raw,now),null)
 assert.ok(parseWeather({code:1,time:time-WEATHER_MAX_AGE_MS/1000},now))
})
test("calendar seasons do not invent weather; manual selections and explicit snow preserved",()=>{
 assert.deepEqual(Array.from({length:12},(_,i)=>seasonFor(i+1)),[3,3,1,1,1,2,2,2,0,0,0,3])
 assert.equal(sceneEffect(12,0,null),0)
 assert.equal(sceneEffect(1,0,0),7)
 assert.equal(sceneEffect(1,0,73),4)
 assert.equal(sceneEffect(2,4,null),4)
 assert.equal(sceneEffect(6,5,null),5)
 assert.equal(sceneEffect(7,0,63),2)
})
test("provider is fixed Narita, no token/location history and strict successful response",async()=>{
 let calls=0
 const mock=async(url,opts)=>{calls++;assert.equal(url,NARITA_WEATHER_URL);assert.ok(opts.signal instanceof AbortSignal);return Response.json({current:{weather_code:3,time}})}
 assert.deepEqual(await fetchNaritaWeather(mock,now),{code:3,time})
 assert.equal(calls,1)
})
test("provider errors, timeout rejection, malformed data and HTTP errors gracefully fall back", async()=>{
 for(const mock of [async()=>{throw Error("offline")},async()=>{throw new DOMException("timeout","TimeoutError")},async()=>new Response("bad"),async()=>Response.json({current:{weather_code:1,time}},{status:429}),async()=>Response.json({current:{weather_code:1,time:time-7200}})])
  assert.equal(await fetchNaritaWeather(mock,now),null)
})
test("owner-only server boundary and visibility/online/offline cancellation wired without save access",()=>{
 const route=readFileSync(new URL("../sites-v23/app/sky/route.ts",import.meta.url),"utf8")
 assert.match(route,/user\?\.userId!==source\.ownerId/)
 assert.ok(route.indexOf("return Response.json")<route.indexOf("await fetchNaritaWeather(fetch)"))
 assert.doesNotMatch(route,/SAVE SLOT|\.prepare\(|\.put\(/)
 const hook=readFileSync(new URL("../sites-v23/app/sky-hook.ts",import.meta.url),"utf8")
 const collection=readFileSync(new URL("../sites-v23/app/collection.tsx",import.meta.url),"utf8")
 assert.ok(collection.includes('export {useSky} from "./sky-hook"'),"collection re-exports useSky")
 for(const name of ["visibilitychange","online","offline","controller?.abort()","WEATHER_REFRESH_MS","parseWeather(reading,now)"])assert.ok(hook.includes(name),name)
 const page=readFileSync(new URL("../sites-v23/app/page.tsx",import.meta.url),"utf8")
 assert.match(page,/useSky\(opts\.sky&&!entry\.publicFixture,now\)/)
 assert.match(page,/sceneEffect\(\+today\.slice\(5,7\),opts\.weather,code\)/)
})

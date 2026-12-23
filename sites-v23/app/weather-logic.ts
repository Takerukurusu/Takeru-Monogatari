// Fixed public city, no personal location or saved data. Open-Meteo WMO codes.
// https://open-meteo.com/en/docs · free non-commercial usage only.
export const NARITA_WEATHER_URL="https://api.open-meteo.com/v1/forecast?latitude=35.78&longitude=140.32&current=weather_code&timeformat=unixtime&timezone=Asia%2FTokyo"
export const WEATHER_REFRESH_MS=30*60*1000
export const WEATHER_MAX_AGE_MS=60*60*1000
const clearCodes=[0,1],cloudCodes=[2,3,45,48],rainCodes=[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99],snowCodes=[71,73,75,77,85,86]
export type WeatherReading={code:number;time:number}
export function weatherEffect(code:unknown):number|null{
 if(typeof code!=="number"||!Number.isInteger(code))return null
 if(clearCodes.includes(code))return 7
 if(cloudCodes.includes(code))return 6
 if(rainCodes.includes(code))return 2
 if(snowCodes.includes(code))return 4
 return null
}
export function parseWeather(raw:unknown,now:number):WeatherReading|null{
 if(!raw||typeof raw!=="object")return null
 const {code,time}=raw as Partial<WeatherReading>
 if(typeof code!=="number"||weatherEffect(code)===null||typeof time!=="number"||!Number.isSafeInteger(time)||!Number.isFinite(now))return null
 const age=now-time*1000
 return age>=-15*60*1000&&age<=WEATHER_MAX_AGE_MS?{code,time}:null
}
export function seasonFor(month:number):number{
 return month<3||month===12?3:month<6?1:month<9?2:0
}
// Seasonal decorations can follow the calendar without inventing rain or snow.
export function sceneEffect(month:number,manual:number,code:number|null):number{
 return weatherEffect(code)??(manual===0?[3,1,0,0][seasonFor(month)]:manual)
}
export async function fetchNaritaWeather(fetcher:typeof fetch,now=Date.now()):Promise<WeatherReading|null>{
 try{
  const r=await fetcher(NARITA_WEATHER_URL,{signal:AbortSignal.timeout(5000)})
  if(!r.ok)return null
  const data=await r.json() as {current?:{weather_code?:unknown;time?:unknown}}
  return parseWeather({code:data?.current?.weather_code,time:data?.current?.time},now)
 }catch{return null}
}

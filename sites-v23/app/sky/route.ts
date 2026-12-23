export const dynamic="force-dynamic"
export async function GET(){
 try{
 const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude=35.78&longitude=140.32&current=weather_code&timezone=Asia%2FTokyo",{signal:AbortSignal.timeout(5000)})
 const a=(await r.json() as {current?:{weather_code:number;time?:string}}).current
 if(!a||!Number.isInteger(a.weather_code)||a.weather_code<0||a.weather_code>99)throw Error()
 return Response.json({code:a.weather_code,time:a.time},{headers:{"Cache-Control":"max-age=900"}})
 }catch{return Response.json({code:null})}
}

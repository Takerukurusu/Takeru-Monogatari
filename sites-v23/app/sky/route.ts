import {configuredBaseline} from "../baseline/source"
import {getChatGPTUser} from "../chatgpt-auth"
import {fetchNaritaWeather} from "../weather-logic"
export const dynamic="force-dynamic"
export async function GET(){
 const source=configuredBaseline(),user=await getChatGPTUser()
 if(!source?.ownerId||user?.userId!==source.ownerId)return Response.json({code:null,time:null},{status:403,headers:{"Cache-Control":"no-store"}})
 const reading=await fetchNaritaWeather(fetch)
 return Response.json(reading??{code:null,time:null},{headers:{"Cache-Control":reading?"private, max-age=900":"no-store"}})
}

import {getChatGPTUser} from "../chatgpt-auth"
import {baselineResponse} from "../baseline-response"
import {configuredBaseline} from "./source"
export const dynamic="force-dynamic"
export async function GET(){
 const user=await getChatGPTUser()
 return baselineResponse(user?.userId??null,configuredBaseline())
}

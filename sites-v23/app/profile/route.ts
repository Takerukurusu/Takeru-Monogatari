import {getChatGPTUser} from "../chatgpt-auth"
import {ownerOnly} from "../owner"
import {profile} from "../server-profile"
export const dynamic="force-dynamic"
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
export async function GET(){
 const user=await getChatGPTUser()
 if(!ownerOnly(user?.userId))return new Response(null,{status:user?403:401,headers})
 return Response.json(profile,{headers})
}

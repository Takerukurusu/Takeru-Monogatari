import {getChatGPTUser} from "../chatgpt-auth"
import {ownerOnly} from "../owner"
import photo from "../../private/v161s.jpg?inline"
export const dynamic="force-dynamic"
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
export async function GET(){
 const user=await getChatGPTUser()
 if(!ownerOnly(user?.userId))return new Response(null,{status:user?403:401,headers})
 const prefix="data:image/jpeg;base64,"
 if(!photo.startsWith(prefix))return new Response(null,{status:503,headers})
 const bytes=Uint8Array.from(atob(photo.slice(prefix.length)),c=>c.charCodeAt(0))
 return new Response(bytes,{headers:{...headers,"Content-Type":"image/jpeg"}})
}

import {env} from "cloudflare:workers"
import {permitted} from "./access"
export function ownerOnly(id:string|null|undefined){
 const expected=(env as unknown as {MOU_OWNER_ID?:string}).MOU_OWNER_ID
 return permitted(id,expected)?id:null
}

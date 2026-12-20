// Run only in the trusted release environment, never with values in command arguments.
import {permitted} from '../sites-v23/app/access.ts'
export function ready(owner,web,tool){
 return permitted(web,owner)&&permitted(tool,owner)
}
if(import.meta.main){
 const {MOU_OWNER_ID,MOU_VERIFIED_WEB_ID,MOU_VERIFIED_MCP_ID}=process.env
 if(!ready(MOU_OWNER_ID,MOU_VERIFIED_WEB_ID,MOU_VERIFIED_MCP_ID)){
  console.error('HOLD: owner mapping not independently confirmed for both channels')
  process.exitCode=2
 }else console.log('Mapping matches. Test actual gateway integration before publication.')
}

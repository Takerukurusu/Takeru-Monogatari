import type {Task} from "../data"
import {read,write,checkpoint} from "../store"
import {dailyPlan,audit,restore,bike,spent,effective,funds,maintenance,school,tokyo,garageTypes,cats,groups,states,actions,tabs} from "../data"
export const dynamic="force-dynamic"
const tools=[
{name:"verify_mou_identity",description:"临时验证当前 MCP 调用者的站点身份。只返回该调用者的站点 ID，不读取或修改存档。",inputSchema:{type:"object",properties:{},additionalProperties:false}},
{name:"read_mou_save",description:"读取猛物語 SAVE SLOT 001 最新存档、编号、已结算、字段字典和近期变更。",inputSchema:{type:"object",properties:{}}},
{name:"sync_mou_save",description:"同步本人确认的猛物語变化。先读取，按 id 局部更新，新增不传 id。周期任务按东京日期自动重置，不重复建项。section=10 日本财务、11 保养节点、12 人物互动、13 校历。section=7 是车库，kind=0里程/1机油机滤/2加油/3维修/4改装/5其他支出，km表显,cost增量日元,litres升数,full满箱，jTitle/jNext/jNote为对应日文。禁止写入证件号、账号、密码。仅明确完成并授权结算时 settle=true。",inputSchema:{type:"object",properties:{rev:{type:"integer"},changes:{type:"array",items:{type:"object",properties:Object.fromEntries(["id","title","note","next","date","due","code","cat","status","action","kind","section","xp","arch","priority","jTitle","jNote","jNext","km","cost","litres","full"].map((k,i)=>[k,{type:i<7?"string":i<13?"integer":i<15||i===21?"boolean":i<18?"string":i===20?"number":"integer"}]))}},settle:{type:"boolean"}},required:["rev","changes"]}}]
export async function POST(req:Request){
 const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
 let raw:unknown
 try{raw=await req.json()}catch{return Response.json({jsonrpc:"2.0",id:null,error:{code:-32700,message:"Parse error"}},{status:400,headers})}
 const rawId=raw&&typeof raw==="object"&&!Array.isArray(raw)?(raw as {id?:unknown}).id:undefined
 const id=typeof rawId==="string"||typeof rawId==="number"||rawId===null?rawId:null
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return Response.json({jsonrpc:"2.0",id:null,error:{code:-32600,message:"Invalid Request"}},{status:400,headers})
 const {method:rawMethod,params:rawParams}=raw as {method?:unknown;params?:unknown}
 if(typeof rawMethod!=="string"||(rawParams!==undefined&&(!rawParams||typeof rawParams!=="object"||Array.isArray(rawParams)))||(rawId!==undefined&&id===null&&rawId!==null))return Response.json({jsonrpc:"2.0",id,error:{code:-32600,message:"Invalid Request"}},{status:400,headers})
 const body=raw as {method:string;params:{protocolVersion?:string;name?:string;arguments:{rev:number;changes:Partial<Task>[];settle?:boolean}}}
 const ok=(result:unknown)=>Response.json({jsonrpc:"2.0",id,result},{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const {method,params}=body
 if(method==="server/discover"||method==="initialize")return ok({supportedVersions:["2026-07-28"],protocolVersion:params?.protocolVersion||"2026-07-28",serverInfo:{name:"Takeru Monogatari",version:"1.0.0"},capabilities:{tools:{}}})
 if(method?.startsWith("notifications/"))return new Response(null,{status:202,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const owner=req.headers.get("oai-authenticated-user-id")
 if(!owner)return new Response(null,{status:401,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 if(method==="tools/list")return ok({tools})
 if(method==="tools/call"&&params?.name==="verify_mou_identity")return ok({content:[{type:"text",text:JSON.stringify({siteUserId:owner})}]})
 if(method!=="tools/call"||!tools.some(t=>t.name===params?.name))return Response.json({jsonrpc:"2.0",id,error:{code:-32601,message:"Unknown method"}},{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 try{
 const a=params.arguments
 const log=params.name==="read_mou_save"?await read(owner):await write(owner,a.rev,a.changes,a.settle===true)
 const {all,paid,exp,lv,sp}=restore(log);const backup=await checkpoint(owner,log).then(()=>tokyo()).catch(()=>null);const f=funds(all)
 const data=params.name==="read_mou_save"?{rev:log.length,plan:dailyPlan(all),audit:audit(log),exp,lv,sp,backup,schoolToday:school(tokyo(),all),finance:{...f,flow:f.cashflow(tokyo().slice(0,7))},maintenance:maintenance(all).map(({kind,from,last,target,due,left,days,alert})=>({kind,from,last,target,due,left,days,alert})),garage:{...bike(all),entries:undefined},allocated:spent(all.find(t=>t.id==="sp-plan")),paid:[...paid],dictionary:{cat:cats,kind:groups,status:states,action:actions,section:tabs,garageKind:garageTypes},all:all.map(t=>Object.fromEntries(Object.entries(t).filter(([k,v])=>v!==""&&v!==false&&!(v===0&&["km","litres","cost"].includes(k))))),last:effective(log).slice(-8),lastRestore:[...log].reverse().find(x=>x.snap)?.stamp}:{rev:log.length,exp,lv,sp,changes:log.slice(a.rev)}
 return ok({content:[{type:"text",text:JSON.stringify(data,(key,v)=>v?.section>=15?{...v,next:undefined}:v)}]})
 }catch(error){return ok({isError:true,content:[{type:"text",text:(error as Error).message==="storage"?"存储暂不可用，先回读再决定是否重试。":(error as Error).message==="conflict"?"版本冲突，请先回读最新存档。":"未同步。请重读存档并检查版本、编号、日期与敏感字段。"}]})}
}

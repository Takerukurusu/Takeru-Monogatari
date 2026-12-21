export const cats=["在留与行政手续","工作与签证规划","学习与日语训练","家庭与宠物来日","住房与搬家","车辆与保养","财务与预算","升学与长期目标"]
export const states=["未开始","进行中","已完成","待确认"],actions=["无需处理","需办理","需回复"]
export const blank={id:"",title:"",cat:0,status:0,action:1,date:"",due:"",next:"",note:"",arch:false,code:"",kind:0,xp:0,section:0,priority:false,jTitle:"",jNext:"",jNote:"",km:0,cost:0,litres:0,full:false,period:""}
export type Task=typeof blank
const rows:[number,string,number,number,string,string,string?,string?][]=[
[3,"跟进肉肉的卫生证书",1,1,"2026-12-24","确认寄出时间及物流，收件后核对信息。","预计寄出日，尚未确认发货。"],
[1,"确认成田机场岗培训时间",3,2,"","收到通知后回复可参加的时间和集合地点。","12 月 7 日面试通过，培训日期未定。"],
[0,"确认个人编号卡领取结果",3,1,"","核对 12 月 14 日的预约是否已办结。","只记录领卡状态。"],
[5,"寄回轻二轮保险材料",3,1,"","确认是否已用回邮信封寄出届出済証复印件。"],
[3,"上海出发前的住宿安排",1,1,"2026-12-28","出发前复核携宠入住要求与到店时间。","宠物友好酒店已预订。"],
[3,"肉肉抵达成田机场",1,1,"2026-12-29","核对航班、检疫材料原件和接机安排。","计划从上海出发。"],
[4,"NURO 光宅内施工",1,1,"2027-01-11","确认到访时段，安排人在家。","已预约。"],
[2,"日语 N3 听说训练",1,1,"","每天练一题，记录没听清的词和卡顿的句型。","N4 模拟已合格。"],
[6,"复盘家庭月度预算",1,1,"","按固定支出、日常消费和收入核对当月结余。"],
[5,"V161S 下次机油保养",1,1,"","核对上次换油里程，每行驶 1,500 公里安排换油。"],
[0,"整理在留更新日程",0,1,"","自行核对在留期限，只填写日期并设置办理计划。"],
[1,"规划正式就业与工作签证",1,1,"","向公司确认正式岗位职责、日语要求和可提供的材料。"],
[3,"跟进母亲求职与弟弟来日计划",1,1,"","核实面点师岗位与雇用条件，再确认弟弟就学安排。"],
[7,"2028 年大学院升学准备",1,1,"","优先比较关东非计算机方向的课程、费用和申请时间。"],
[7,"2031 年在日生活目标",0,0,"","按年复盘在留、就业稳定性与购车储备。"],
[2,"完成日语学校阶段考试",2,0,"2026-12-18","拿到成绩后整理错题。"],
[5,"首次磨合换油和更换滤芯",2,0,"2026-12-05",""],
[4,"新居水电燃气开通",2,0,"2026-11-28",""],
[0,"完成住址与世带变更",2,0,"2026-11-20",""],
[6,"确认新婚补助到账",2,0,"2026-12-07",""],
[0,"驾驶证再交付",2,0,"2026-12-08",""],
[1,"东京赤坂公司面试通过",2,0,"2026-12-07",""]]
const base=rows.map(([cat,title,status,action,date,next,note="",due=""],i)=>({...blank,id:"s"+i,cat,title,status,action,date,next,note,due}))
export const groups=["主线","每日","周常","支线","限时","等待触发","规划","已取消"]
export const tabs=["任务","角色","资产","成就","履历","关系","创作","车库","培养","同步","财务","保养节点","互动","校历","存档操作","回忆录","车库档案"]
const bind:[string,number,number?][]=[
["T04",4,80],["T06-01",5,30],["M01-08",5,30],["M02-05",5,10],["",4],["T08",4,200],["T10 / M01-NET",5,30],["D02",1],["",2],["WK01",2],["",6],["",6],["WK02",2],["",6],["",6],["T07",4,80],["",2],["M02",0],["",0],["M01-09",0,80],["M03-02",0,30],["T06",4,80]]
base.forEach((t,i)=>{const [code,kind,xp=0]=bind[i];Object.assign(t,{code,kind,xp})})
base[0].note="材料已寄东北，预计 12 月 24 日寄出证书。签发、收件均待核实。"
base[0].next="跟进签发与寄出，收到后核对原件及首针电子证明说明。"
base[3].title="核对轻二轮登记材料补交"
base[3].next="确认三井住友海上是否已收届出済証复印件，核对回邮或现场补交情况。"
base[6].note="NURO 光 2G，09:00–12:00 宅内施工。实际开通后再结算。"
base[7].note="N4 模拟已合格。近期目标 N3，长期提升至 N2 口语。"
base[12].title="跟进母亲的中式面点师求职"
base[12].next="核对招聘方、工作内容和雇用条件。"
base[17].title="完成新居燃气及热水器开通"
base[19].note="60 万日元已包含在 12 月 7 日资金快照。"
const extra:[string,string,number,number,number,string?,string?,number?,string?][]=[
["M01-GAS","绑定 CD Energy カテエネ",4,0,1,"核对燃气账户关联状态。"],
["T09 / M04","旧宿舍退宿与学校地址变更",4,0,3,"核对月底退宿、交接和学校登记结果。"],
["M02-06-A","确认保险标章已粘贴",5,5,3,"核对车牌上的标章。"],
["M01-10 / M05","等待国保退款",6,5,3,"实际到账后更新资金快照。"],
["M01-UR","UR 入住点检表",4,5,3,"暂缓。原有损伤已拍照。"],
["M01-MW","核实微波炉购置情况",4,5,3,"确认是否仍需购买。"],
["W02","确认机场新公司入职与排班",1,5,3,"等待公司正式通知。"],
["","等待考试成绩和升降班结果",2,5,3,"收到结果后复盘错题。"],
["D01","语言学校正常出席",2,1,1,"仅上课日。出勤率以学校记录为准。"],
["","陶艺回国行程",3,4,1,"出发前核对行程。","2026-12-25"],
["","肉肉出发前复查",3,3,3,"按兽医建议确认复查结果和身体状况。"],
["","弟弟来日就学与家庭在留方案",3,6,0,"待母亲工作与在留方向明确后再评估。"],
["","陶艺的技人国就业方向",1,6,0,"核对机场岗位、工作内容和学历关联。"],
["","风挡漏风优化",5,6,0,"待决定，暂缓性能改装。"],
["","专辑《猛物語》制作",7,3,1,"确认剩余曲目的 Demo 和录音进度。"],
["","留学与日语能力提升",2,0,1,"巩固听说与课堂表现。"],
["","升学或就业，建立稳定在留基础",7,0,1,"并行比较非 IT 修士与正式就业路径。"],
["","家庭经济安全与生活自由",6,0,1,"每月复盘收支与可自由安排的时间。"],
["M01-BANK","駿河銀行地址变更",0,0,2,"","2026-12-17"],
["M02-06","收到自赔责保险标章",5,0,2,"","2026-12-11",10],
["M02-01","自赔责变更与再交付",5,0,2,"","2026-12-01",0,"保险差额 840 日元已付。"],
["T02","核对 PayPay Card 扣款",6,4,2,"","2026-11-27",0,"20,353 日元。"],
["S01","预订上海宠物友好酒店",3,3,2,"","2026-12-10",30],
["L01","首次正式工作",1,3,2,"","",80],
["","入境日本及语言学校入学",2,0,2,"","2026-06-29"],
["","取得日本驾驶证",5,0,2,"","2026-08-25"],
["","登记通称名",0,0,2,"","2026-10-21"],
["","办理结婚登记",3,0,2,"","2026-10-29"],
["","签订 UR 租约",4,0,2,"","2026-11-09"],
["","UR 最终确认",4,0,2,"","2026-11-16"],
["","领取新居钥匙",4,0,2,"","2026-11-21"],
["","在留卡、原个人编号卡及国保地址变更",0,0,2,"","2026-11-20"],
["","邮局与 povo 地址变更",0,0,2,"","2026-11-23"],
["","ゆうちょ地址变更",0,0,2],
["","开通自来水",4,0,2],
["","开通电力",4,0,2,"","2026-11-25"],
["","拍照保存新居旧损伤",4,0,2,"","2026-11-30"],
["","完成新婚补助课程与问卷",6,0,2,"","2026-11-20"],
["","陶艺回国航班变更确认",3,0,2,"","2026-11-30"],
["","购置肉肉的航空箱",3,3,2],
["","完成 161cc 扩缸",5,3,2,"","2026-11-14"],
["","轻二轮白牌登记",5,0,2],
["","安装高风挡与手部风挡",5,3,2,"","2026-12-04"],
["","驾照地址及通称名变更",0,0,2,"","2026-11-30"],
["","天妇罗日本橋入职",1,3,2,"","2026-12-01",0,"工作一天后已离职。"],
["","一米三餐招聘",1,7,3,"","2026-11-16"],
["","Rakuten 主号停用",0,7,3,"","2026-11-23"]]
export const seed:Task[]=[...base,...extra.map(([code,title,cat,kind,status,next="",date="",xp=0,note=""],i)=>({...blank,id:"q"+i,code,title,cat,kind,status,next,date,xp,note,action:status===2||[5,6,7].includes(kind)?0:1,arch:kind===7}))]
function info(section:number,rows:string[][]){rows.forEach(([title,note,date=""],i)=>seed.push({...blank,id:"r"+section+"-"+i,section,title,note,date,action:0}))}
info(1,[["来栖　猛","異文化創造者｜千万の残響（SS）"],["能力评级","语言 A｜职业 A｜经济 C｜生活 S｜创作 SS｜社交 A｜知识学识 A｜身体 D｜日本定着 B"],["状态","HP 未评估｜MP 未评估｜ST 未评估｜出勤率 待核实"],["在线章节","第三章・成田新生活篇",""],["定居路线","留学 → 進学 / 就職 → 安定した在留 → 長期定住"],["经验规则","D 10 · C 30 · B 80 · A 200 · S 500 · SS 2,000 EXP。升级需当前等级 × 100 EXP，每级 +1 SP，仅用于发展方向。失败无惩罚，日常生活不强制打卡。"],["每周复盘","记录真实能力突破、作品与生活变化，不按任务数量评价。"]])
info(2,[["日本资金","2440047","2026-12-07"],["住宅","成田 UR 橋賀台 3DK · 一年房租与共益费已预付。千叶县营水道、Octopus 电力、CD Energy 燃气、NURO 光 2G。"],["载具","Suzuki Address V125S · CF4MA · 灰色限量版 → V161S。购入 110,000 円，扩缸 115,000 円。12/15 里程 14,302 km，约 22.47 km/L。"],["装备","KN 61 mm 缸、NCY 开闭盘、PG 离合、KOSO × KN、加大喷油嘴、YSS 后减震、高风挡与手部风挡。R9000 10W-40。"],["电子设备","Apple 设备型号及到货待核实 · PSV"],["身份与资格","留学 · 通称名 · 普通及大型自动二轮驾照"],["职业","成田机场安保、BE KOBE、天妇罗日本橋均为过往经历。东京赤坂公司面试已通过，培训未定。"],["家庭","陶艺 · 肉肉 · 母亲 · 弟弟"],["探索","中国大陆、台湾、澳大利亚维州。日本 3 / 47 · 千叶、东京、神奈川。"],["收藏","文玩核桃 · 日产钥匙扭蛋 2 枚（含隐藏款）"],["日本现金流","夫妻月固定支出约 20 万円，配偶收入约 15 万円，兼职目标每月 8 万円以上。按最新账单复核。","2026-11-17"],["日本负债与净资产","信用卡应付、负债及净资产待核实。国保退款尚未计入，预付房租不重复扣除。经济评级 C 待复评。"]])
info(3,[["生活基盤確立","新居水、电、燃气及热水器可用。"],["千万の残響","SS · 音乐累计千万播放，约 14,000 粉丝。"],["異文化創造者","跨国学习、生活与创作经历。"],["首次正式工作","L01 · B · 历史结算 80 EXP"],["系列记录 · 日本探索","千叶、东京、神奈川 · 3 / 47"],["隐藏记录","原隐藏成就清单待核对。隐藏曲候选不计为已解锁成就。"]])
info(4,[["澳洲求学","墨尔本 MLC、Nazareth College。RMIT 短期录音学习，非学历。"],["澳洲生活","汽车与摩托车驾照、餐饮与超市工作、独立旅行。"],["学历与语言","国内计算机应用大专 · JLPT N1 证书。实际听说另行训练。"],["职业经历","IT 技术支持近五年、储备店长、录音混音及音乐副业。"],["生活经历","约 5–6 次租房，历史最高月收入约 15,000 元，积蓄峰值约 15 万元，仅作履历。"],["音乐经历","演出、赛事评委与主办、跨国合作。"],["历史章节","第二章・成田の新生活・拠点建設期"],["初始存档","八阶段人物初始化 · 15,940 EXP · 17 SP。八阶段原始分段待核对。","2026-11-24"],["成长记录","11/28 · 16,080　12/02 · 16,170　12/11 · 16,760 → 16,770　12/19 · 16,800 → 16,880 EXP。"]])
info(5,[["陶艺与家人","家庭生活、求职和来日安排"],["成田市役所","登记、国保与新婚补助"],["成田中央日本语学校 · 事务老师","学籍、出勤、退宿与地址登记"],["UR 管理事务所","住房交接与点检"],["三井住友海上成田支社","自赔责保险与标章"],["千叶运输支局","轻二轮登记"],["CF 改装店","V161S 改装与保养 · 中文联系"],["东京赤坂公司","成田机场岗位与培训"],["天妇罗日本橋店长","过往兼职"],["ANA · 动物检疫所 · 海关","肉肉的运输与检疫"]])
info(6,[["专辑《猛物語》","8 / 12 · 满意的 Demo 计制作完成，正式录音另计。逐曲状态待确认。","2026-11-24"],["正式曲序","記憶回廊｜人民劇場｜青春電波｜存在抹消｜昔日残像｜無音期間｜夜行成田｜異郷漂流｜存在証明｜在留期限｜残響不滅｜未完物語"],["10 · 在留期限","Liquid Drum & Bass × Cinematic Hip-Hop × Progressive Electronic · 174 / 87 BPM。忧虑与希望，车站广播、列车、城市环境音。"],["隐藏候选 · 究極幻姫","アルティメット・プリンセス · 未开始，收录待定。"]])
export type EventRow={task:Task,stamp:string,award?:number,snap?:EventRow[]}
export const tokyo=(stamp=Date.now())=>new Date(stamp+32400000).toISOString().slice(0,10)
export const weekStart=(date:string)=>{const d=new Date(date);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)}
export function effective(log:EventRow[]){
 for(let i=log.length-1;i>=0;i--)if(log[i].snap)return [...log[i].snap!,...log.slice(i+1)]
 return log
}
export function school(date:string,all:Task[]){
 const override=all.find(t=>t.id==="cal-"+date&&!t.arch)
 if(override)return override.kind
 if(date==="2026-12-24"||date==="2026-12-25")return 2
 if(date>"2027-01-05"&&![0,6].includes(new Date(date).getUTCDay()))return 2
 return date>="2026-12-26"&&date<="2027-01-05"||[0,6].includes(new Date(date).getUTCDay())?0:1
}
export function recurring(t:Task){return !t.section&&[1,2].includes(t.kind)&&!seed.some(x=>x.id===t.id&&x.status===2)}
export function restore(log:EventRow[],date=tokyo()){
 const map=new Map(seed.map(t=>[t.id,t])),paid=new Set(seed.filter(t=>!t.section&&t.status===2).map(t=>t.id))
 let exp=16880
 const periods=new Map<string,string>()
 for(const e of effective(log)){
   const t={...blank,...map.get(e.task.id),...e.task}
   if(recurring(t)&&t.status===2){
     if(map.get(t.id)?.status!==2||!periods.has(t.id))periods.set(t.id,t.period||tokyo(Date.parse(e.stamp)))
   }else periods.delete(t.id)
   map.set(t.id,t)
   if(e.award&&e.award>0&&!paid.has(t.id)){exp+=e.award;paid.add(t.id)}
 }
 const all=[...map.values()]
 for(const t of all){
   const d=periods.get(t.id)
   if(d&&d<(t.kind===1?date:t.id==="s8"?date.slice(0,7)+"-01":weekStart(date)))map.set(t.id,{...t,status:0,action:1,date:"",due:"",period:""})
 }
 const lv=Math.floor((1+Math.sqrt(1+exp*.08))/2), progress=exp-50*lv*(lv-1)
 return {all:[...map.values()],paid,exp,lv,progress,sp:lv-1}
}
export function lastAward(log:EventRow[]){
 const a=effective(log),e=[...a].reverse().find(x=>x.award&&x.award>0)
 return e?a.filter(x=>x.stamp===e.stamp&&x.award&&x.award>0):[]
}
export function rewind(log:EventRow[]){
 const a=effective(log),items=lastAward(log)
 if(!items.length)throw Error("empty")
 const prior=restore(a.slice(0,a.indexOf(items[0]))),affected=new Set(items.map(e=>e.task.id))
 const out=a.map(e=>{
   if(!affected.has(e.task.id)||e.stamp<items[0].stamp||e.stamp!==items[0].stamp&&e.task.status!==2)return e
   const old=prior.all.find(x=>x.id===e.task.id)
   return {...e,award:0,task:{...e.task,status:old?.status??0,priority:old?.priority??false,action:old?.action??1}}
 })
 const {all,sp}=restore(out)
 if(spent(all.find(t=>t.id==="sp-plan")).reduce((s,n)=>s+n,0)>sp)throw Error("sp")
 return out
}
export const accounts=["ゆうちょ","スルガ銀行","メルペイ","现金","信用卡应付","其他负债"]
export const banksJa=["ゆうちょ","スルガ銀行","メルペイ","現金","カード未払","その他の負債"]
export function funds(all:Task[],date=tokyo()){
 const rows=all.filter(t=>t.section===10&&(!t.arch||t.id.startsWith("linked-")&&t.code!=="detached")&&t.date<=date).sort((a,b)=>a.date.localeCompare(b.date))
 const start=[793808,1524689,121550,null,null,null] as (number|null)[]
 const dates=["2026-12-07","2026-12-07","2026-12-07","","",""]
 for(const t of rows)if(t.kind<6&&t.date>=dates[t.kind]){dates[t.kind]=t.date;start[t.kind]=t.cost}
 const sum=(a:(number|null)[])=>a.reduce<number>((s,b)=>s+(b??0),0)
 const asset=sum(start.slice(0,4)),debt=sum(start.slice(4)),net=start.includes(null)?null:asset-debt
 const cashflow=(month:string)=>[6,7].map(k=>rows.filter(t=>t.kind===k&&t.date.startsWith(month)).reduce((s,t)=>s+t.cost,0))
 return {amounts:start,dates,asset,debt,net,cashflow}
}
export function maintenance(all:Task[],date=tokyo()){
 const b=bike(all)
 const checks=Array.from({length:7},(_,kind)=>{
 const r=all.find(t=>!t.arch&&t.id==="maint-"+kind)
 const service=b.entries.find(t=>t.kind===3&&t.code==="part-"+kind&&t.date<=date&&(!r||t.date>r.date))
 const from=service?service.km:r?.km||[12755,12755,0,12625,0,0,0][kind]
 const last=service?.date||r?.date||["2026-09-13","2026-09-13","2026-09-28","2026-09-02","2026-09-28","2026-09-10","2026-09-01"][kind]
 const target=r?r.cost:[16000,21000,0,0,0,0,0][kind],due=r?r.due:kind===6?"2031-09-01":""
 const left=target?target-b.km:null,days=due?(Date.parse(due)-Date.parse(date))/86400000:null
 return {kind,from,last,target,due,left,days,service,alert:left!==null&&left<=200||days!==null&&days<=30}
 })
 return checks
}
export async function hash(data:unknown){
 const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(data)))
 return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,"0")).join("")
}
export async function snapshot(log:EventRow[]){
 const s=restore(log),data={format:"MOU-001/1",revision:log.length,exp:s.exp,lv:s.lv,sp:s.sp,records:s.all,log:effective(log)}
 return {data,digest:await hash(data)}
}
export const expenses=[110000,77674,550,42375,1723,7286,13752,14150,6142,115000,7400]
export const expenseNames=["车价","维修保养","防盗","实用装备","外观","工具","骑行装备","保险","燃油","动力改装","登记税费"]
export const expenseJa=["車体","整備","防犯","実用装備","外装","工具","ライディング用品","保険","燃料","性能改造","登録・税金"]
export const garageTypes=["里程","换油和机滤","加油","维修保养","改装","其他支出"]
export const garageJa=["走行距離","オイル・フィルター交換","給油","整備","カスタム","その他の支出"]
export function bike(all:Task[]){
 const entries=all.filter(t=>t.section===7&&!t.arch).sort((a,b)=>b.date.localeCompare(a.date)||b.km-a.km)
 const latest=entries.filter(t=>t.km>=14302).sort((a,b)=>b.km-a.km)[0]
 const km=latest?.km||14302,oil=Math.max(14234,...entries.filter(t=>t.kind===1).map(t=>t.km)),due=oil+1500
 const totals=expenses.slice()
 all.filter(t=>t.section===7).forEach(t=>totals[[1,1,8,1,9,3][t.kind]]+=t.cost)
 const cost=totals.reduce((s,a)=>s+a,0)
 return {km,date:latest?.date||"2026-12-15",oil,due,remain:due-km,cost,totals,entries}
}
export function spent(t?:Task){return (t?.note||"0,0,0,0,0,0,0,0,0").split(",").map(Number)}

export function dailyPlan(all:Task[],today=tokyo()){
 const live=all.filter(t=>!t.section&&!t.arch&&t.status!==2&&t.kind!==7&&(t.id!=="q8"||school(today,all)===1))
 const waiting=(id:string)=>live.some(t=>t.id===id&&t.kind===5&&!t.action&&!t.due&&!t.date&&!t.priority)
 const paired=waiting("s1")&&waiting("q6")
 const days=(d:string)=>d?(Date.parse(d)-Date.parse(today))/86400000:Infinity
 const ids=live.filter(t=>days(t.due)<=1||t.kind!==5&&(t.priority&&days(t.date||today)<=0||t.action&&t.date===today)).sort((a,b)=>days(a.due)-days(b.due)||Number(b.priority)-Number(a.priority)||a.id.localeCompare(b.id)).slice(0,3).map(t=>t.id)
 return {ids,paired}
}
export function audit(log:EventRow[],today=tokyo()){
 const rev=log.length,idx=log.map(e=>e.task.id).lastIndexOf("sync-check"),last=log[idx]
 const newer=log.slice(idx+1),changed=new Set(newer.map(e=>e.task.id))
 const reset=newer.some(e=>e.snap)
 return {checkedAt:last?.stamp,checkedRev:idx<0?null:idx,pending:changed.size,reset,current:!!last&&last.task.date===today&&idx===rev-1&&tokyo(Date.parse(last.stamp))===today}
}

export function annualCompletions(log:EventRow[],year:string){
 const hits=new Map<string,Task>()
 const prev=new Map(seed.map(t=>[t.id,t]))
 for(const t of seed)if(!t.section&&t.status===2&&t.date.startsWith(year))hits.set(t.id,t)
 for(const e of effective(log)){
 const t=e.task,old=prev.get(t.id);prev.set(t.id,t)
 if(t.section||t.kind===7||t.status!==2)continue
 const day=t.period||tokyo(Date.parse(e.stamp))
 if(!day.startsWith(year)||old?.status===2&&(!recurring(t)||old.period===t.period))continue
 const key=recurring(t)?t.id+"/"+(t.kind===1?day:t.id==="s8"?day.slice(0,7):weekStart(day)):t.id
 hits.set(key,{...t,date:day})
 }
 return [...hits.values()]
}

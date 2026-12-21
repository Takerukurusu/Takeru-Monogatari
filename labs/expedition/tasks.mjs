import {dailyPlan} from '../../sites-v23/app/data.ts'
export function tasks(all,day){
 const active=all.filter(t=>!t.section&&!t.arch&&t.kind!==7)
 return {active,open:active.filter(t=>t.status!==2),today:dailyPlan(all,day).ids}
}

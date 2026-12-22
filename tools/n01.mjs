// N01 goal tracking + habit heatmap data.
export function goalProgress({current,target}){return target?Math.min(1,current/target):0;}
export function heatmap(dates,year){
  const m={};for(const d of dates)if(d.startsWith(String(year)))m[d]=(m[d]||0)+1;return m;
}
export function weeklySummary(events){ // [{date,award}]
  const by={};for(const e of events){const d=new Date(e.date);const wk=`${d.getUTCFullYear()}-W${Math.ceil(((d-new Date(Date.UTC(d.getUTCFullYear(),0,1)))/864e5+1)/7)}`;by[wk]=(by[wk]||0)+(e.award||0);}return by;
}

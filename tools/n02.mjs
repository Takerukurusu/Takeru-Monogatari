// N02 focus timer + daily plan generator.
export function focusSessions(minutes,focus=25,rest=5){
  const out=[];let left=minutes;
  while(left>=focus){out.push({type:'focus',min:focus});left-=focus;if(left>=rest){out.push({type:'rest',min:rest});left-=rest;}}
  if(left>0)out.push({type:'focus',min:left});
  return out;
}
export function dailyPlan(tasks,limit=5){
  return [...tasks].filter(t=>!t.done).sort((a,b)=>(b.priority||0)-(a.priority||0)).slice(0,limit);
}

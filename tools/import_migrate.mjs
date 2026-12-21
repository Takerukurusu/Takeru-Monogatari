// M06 import validation + version migration check. Read-only.
export function validateImport(data){
  const issues=[];
  if(!data||typeof data!=='object')return['not an object'];
  if(!data.version)issues.push('missing version');
  if(!Array.isArray(data.events))issues.push('events not array');
  else for(const e of data.events)if(!e.id)issues.push('event missing id');
  return issues;
}
export function migrationPath(from,to,steps){ // steps: {v26:'v27',v27:'v28'}
  const path=[from];let cur=from,guard=0;
  while(cur!==to&&steps[cur]&&guard++<20){cur=steps[cur];path.push(cur);}
  return cur===to?path:null;
}

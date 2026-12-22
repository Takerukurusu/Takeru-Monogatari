// M03 notification queue + i18n completeness.
export class NotifyQueue{
  constructor(){this.q=[];this.seen=new Set();}
  push(id,text){if(this.seen.has(id))return false;this.seen.add(id);this.q.push({id,text});return true;}
  drain(){const out=this.q;this.q=[];return out;}
}
export function nextBackup(lastISO,intervalH=24){
  if(!lastISO)return null;
  return new Date(new Date(lastISO).getTime()+intervalH*36e5).toISOString();
}
export function i18nGaps(dicts){ // {zh:{k:v},ja:{},en:{}}
  const keys=new Set(Object.values(dicts).flatMap(d=>Object.keys(d)));
  const gaps={};
  for(const[lang,d]of Object.entries(dicts)){gaps[lang]=[...keys].filter(k=>!(k in d)||!d[k]);}
  return gaps;
}

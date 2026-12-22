// M02 chart data + shortcuts.
export function seriesByMonth(records,valueKey){
  const m={};for(const r of records){const k=r.date.slice(0,7);m[k]=(m[k]||0)+(r[valueKey]||0);}
  return Object.keys(m).sort().map(k=>({month:k,value:m[k]}));
}
export function normalize(series){
  const max=Math.max(1,...series.map(s=>s.value));
  return series.map(s=>({...s,ratio:+(s.value/max).toFixed(3)}));
}
export const SHORTCUTS=[{key:'q',action:'quick-ledger'},{key:'t',action:'new-task'},{key:'g',action:'garage'},{key:'/',action:'search'}];
export function shortcutAction(key){return SHORTCUTS.find(s=>s.key===key)?.action||null;}

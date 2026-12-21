// M04 offline sync conflict + perf budget.
export function conflicts(local,remote){
  const out=[];
  for(const id in local){
    if(remote[id]&&local[id].rev!==remote[id].rev&&JSON.stringify(local[id].data)!==JSON.stringify(remote[id].data))
      out.push({id,localRev:local[id].rev,remoteRev:remote[id].rev});
  }
  return out;
}
export function perfBudget({jsKB,cssKB,imgKB},{js=600,css=80,img=3000}={}){
  const over=[];
  if(jsKB>js)over.push(`js ${jsKB}>${js}`);
  if(cssKB>css)over.push(`css ${cssKB}>${css}`);
  if(imgKB>img)over.push(`img ${imgKB}>${img}`);
  return{ok:over.length===0,over};
}

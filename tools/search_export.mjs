// M01 search + export. Pure functions.
export function search(items,q){
  if(!q)return items;
  const s=q.toLowerCase();
  return items.filter(i=>JSON.stringify(i).toLowerCase().includes(s));
}
export function toCSV(rows,cols){
  const esc=v=>`"${String(v??'').replaceAll('"','""')}"`;
  return [cols.join(','),...rows.map(r=>cols.map(c=>esc(r[c])).join(','))].join('\n');
}
export function themeTokens(name){
  const themes={night:{bg:'#07152E',panel:'#102342',gold:'#E6BD62'},dawn:{bg:'#1B2A4A',panel:'#24365E',gold:'#F5D78A'}};
  return themes[name]||themes.night;
}

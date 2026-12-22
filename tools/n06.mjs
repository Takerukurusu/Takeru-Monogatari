// N06 calendar view + quick ledger entry.
export function monthGrid(year,month){const first=new Date(year,month-1,1);const start=(first.getDay()+6)%7;const days=new Date(year,month,0).getDate();const cells=[];for(let i=0;i<start;i++)cells.push(null);for(let d=1;d<=days;d++)cells.push(d);return cells;}
export function quickEntry(amount,cat){return {amount,cat,date:new Date().toISOString().slice(0,10)};}

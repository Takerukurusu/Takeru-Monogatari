// N07 achievements + export backup.
export function achievements(stats){const out=[];if(stats.done>=10)out.push('十任务达成');if(stats.streak>=7)out.push('七日连击');if(stats.exp>=1000)out.push('千经验');return out;}
export function exportBackup(data){return JSON.stringify({format:'MOU-BACKUP/1',at:new Date().toISOString(),data});}

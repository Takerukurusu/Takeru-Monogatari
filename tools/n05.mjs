// N05 global search + reminders.
export function searchAll(items,q){const s=q.trim().toLowerCase();if(!s)return[];return items.filter(i=>JSON.stringify(i).toLowerCase().includes(s));}
export function dueSoon(tasks,today,days=3){const end=new Date(today);end.setDate(end.getDate()+days);return tasks.filter(t=>t.due&&t.due>=today&&new Date(t.due)<=end);}

import {annualCompletions,effective} from '../../sites-v23/app/data.ts'
export function growth(log,year){
 return {completed:annualCompletions(log,year).length,awards:effective(log).filter(e=>e.task.date.startsWith(year)).reduce((s,e)=>s+(e.award||0),0)}
}

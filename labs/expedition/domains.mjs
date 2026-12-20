import {restore} from '../../sites-v23/app/data.ts'
import {tasks} from './tasks.mjs'
import {character} from './character.mjs'
import {finance} from './finance.mjs'
import {garage} from './garage.mjs'
import {growth} from './growth.mjs'
import {history} from './history.mjs'
export {tasks,character,finance,garage,growth,history}
export function project(rows,day){
 const log=rows.filter(e=>e.stamp.slice(0,10)<=day)
 const state=restore(log,day)
 return {day,tasks:tasks(state.all,day),character:character(state),finance:finance(state.all,day),
  garage:garage(state.all),growth:growth(log,day.slice(0,4)),history:history(log)}
}

// Presentation-only events. Replay must never write tasks or grant awards.
export function scenes(previous,view,report){
 const sequence=[{kind:'travel',title:'踏上北岛小径',detail:view.day+' · '+view.garage.km+' km'}]
 if(previous&&view.character.lv>previous.character.lv)sequence.push({kind:'level',title:'星灯点亮',detail:'Lv. '+previous.character.lv+' → '+view.character.lv})
 if(report.completed>=30&&(!previous||previous.growth.completed<30))sequence.push({kind:'medal',title:'三十枚足印',detail:'本年完成 30 项练习'})
 if(view.garage.remain<=200)sequence.push({kind:'service',title:'驿站灯火',detail:'距模拟保养节点 '+view.garage.remain+' km'})
 sequence.push({kind:'camp',title:'夜宿山间',detail:report.plans[0]?.advice??'整理旅行札记'})
 return sequence
}

// Read-only pixel RPG projection. No identity, memo, event history or storage access.
export function passport({stats,km}){
 if(!Array.isArray(stats)||stats.length!==9||![...stats,km].every(x=>Number.isSafeInteger(x)&&x>=0))throw Error("invalid")
 return [true,stats[0]>0,km>=100,stats[8]>0]
}
export const stops={
 zh:{title:'北岛集章册',places:['出发海岸','风帆港','山巅车站','归航之夜'],clues:['旅程起点','完成第 1 项委托','累计骑行 100 km','点亮归航灯塔'],story:['盐风吹过海岸，第一封信在等你。','白帆越过礁石，船长留下了一枚船锚印。','山路尽头，最后一班列车正穿过松林。','远处的渔火一盏盏亮起，光束划过海湾。']},
 ja:{title:'北島スタンプ帳',places:['旅立ちの浜','帆船の港','峠の駅','帰港の夜'],clues:['出発地点','依頼 1 を完了','累計 100 km 走行','灯台を点灯'],story:['潮風の中で最初の手紙が待っている。','白い帆が岩礁を越え、船長が錨の印を残した。','峠の向こう、終列車が松林を抜けていく。','漁火が一つずつ灯り、光が湾を横切る。']},
 en:{title:'Island stamp book',places:['First shore','Sail harbor','Summit station','Homecoming'],clues:['Starting point','Finish quest 1','Ride 100 km in total','Light the beacon'],story:['The first letter waits in the salt breeze.','A white sail clears the reef. The captain leaves an anchor stamp.','At the end of the pass, the last train slips through the pines.','Fishing boats light up one by one as a beam crosses the bay.']}
}

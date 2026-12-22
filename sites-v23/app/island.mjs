import {fresh, apply} from "./engine.mjs"
import {passport, stops} from "./passport.mjs"

// Only the aggregate crosses into the offline game. Never load or persist a player.
export function journey(days, ja) {
  if (!Number.isSafeInteger(days) || days<0) throw Error("days")
  const s=fresh("Aster")
  const quests=ja ? ["灯台の手紙を訳す","港の当番を引き受ける","補給費を計算する","宿の部屋を整える","北島の地図を描く","谷の商隊を訪ねる","潮汐の手引きを読む","峠道を下見する","帰港の灯台をともす"]
    : ["译出灯塔来信","接下港口值班","核算补给费用","整理驿站客房","绘制北岛地图","拜访山谷商队","研究潮汐手册","骑行勘察山道","点亮归航灯塔"]
  for (let i=0; i<Math.min(days,quests.length); i++) {
    apply(s,"take",i)
    apply(s,"finish",i)
    apply(s,"ride",20)
  }
  const stamps=passport(s)
  const places=stops[ja?"ja":"zh"].places.map((name,i)=>({name,earned:stamps[i]}))
  return {count:s.done.length,km:s.km,places,quests}
}

import {seed,Task} from "./data"
import {privateInfo} from "./data"
export type L=(cn:string,ja:string)=>string

export function jp(t:Task,k:"title"|"note"|"next"){
 const v=t[k]||""
 if(!v)return ""
 if(t.id==="s15"&&k==="note"&&v===privateInfo().special[0])return privateInfo().special[1]
 const tr=t[k==="title"?"jTitle":k==="next"?"jNext":"jNote"]
 if(tr)return tr
 if(t.id==="r2-0"&&k==="note")return v
 const i=seed.findIndex(a=>a.id===t.id)
 if(i>=0&&seed[i][k]===v)return privateInfo().translations[i]?.[k==="title"?0:k==="next"?1:2]||v
 return v
}
export const dateJ=(d=new Date())=>d.toLocaleDateString("sv-SE",{timeZone:"Asia/Tokyo"})
export const n=(v:number)=>v.toLocaleString("en-US")
export const prefs="北海道 青森 岩手 宮城 秋田 山形 福島 茨城 栃木 群馬 埼玉 千葉 東京 神奈川 新潟 富山 石川 福井 山梨 長野 岐阜 静岡 愛知 三重 滋賀 京都 大阪 兵庫 奈良 和歌山 鳥取 島根 岡山 広島 山口 徳島 香川 愛媛 高知 福岡 佐賀 長崎 熊本 大分 宮崎 鹿児島 沖縄".split(" ")
export const cnPrefs="北海道 青森 岩手 宫城 秋田 山形 福岛 茨城 栃木 群马 埼玉 千叶 东京 神奈川 新潟 富山 石川 福井 山梨 长野 岐阜 静冈 爱知 三重 滋贺 京都 大阪 兵库 奈良 和歌山 鸟取 岛根 冈山 广岛 山口 德岛 香川 爱媛 高知 福冈 佐贺 长崎 熊本 大分 宫崎 鹿儿岛 冲绳".split(" ")
export const cities=["千叶","东京","神奈川"]
export const stats="语言 职业 经济 生活 创作 社交 知识 身体 定着".split(" "),statsJ="語学 職業 経済 生活 創作 交流 知識 体力 定着".split(" ")

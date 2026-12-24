// 6.5 map walking, phase 2: Narita pixel mini-map prototype (pure logic).
// Landmarks are the producer's fixed list: Narita Station, Shinshoji
// Omotesando, Narita Airport, Hashigadai, AEON TOWN (next to
// Hashigadai), Kozu-no-Mori and Naritasan Park. No school landmark.
// Fictional prototype data only: no save reads/writes, no network, no cost.
//
// Legend: "." grass, "=" road, "+" plaza are walkable.
//         "#" building, "T" tree, "~" water, "R" rail, "^" hill are blocked
//         (no walking through walls, into water, or up hills).

export type Point = { x: number; y: number }

export const MAP_ROWS: readonly string[] = [
  "TTTTTTT..T..T........^^^",
  "TTTTTTT...T...######.^^^",
  "TTTTTTT.T....T######.^^^",
  "TTTTTTT....T..######...^",
  "TTTTT...T....++++++++T..",
  "TTTTT....###.++++++++...",
  "R.....##.###.##.==.##.T.",
  "R..T..##....T##.==.##...",
  "RR######..T.....==.##+++",
  "RR######+++..##.==...+++",
  "RR######+++=============",
  "R....==============T..++",
  "R..###T....###..==..T.++",
  "~~~~~~~~~~~~~~~~==~~~~~~",
  "..T.........T...==.~~~..",
  ".......T................",
]

export const MAP_W = MAP_ROWS[0].length
export const MAP_H = MAP_ROWS.length

const WALKABLE = new Set([".", "=", "+"])

/** How far (Manhattan) a blocked click may snap to the nearest walkable tile. */
export const SNAP_RADIUS = 3

export const START: Point = { x: 9, y: 10 }

export type Landmark = {
  id: string
  nameZh: string
  nameJa: string
  x: number
  y: number
  panelZh: string
  panelJa: string
  /** Optional in-app destination (the Hashigadai stop returns home). */
  href?: string
  hrefLabelZh?: string
}

export const LANDMARKS: readonly Landmark[] = [
  {
    id: "station",
    nameZh: "成田站",
    nameJa: "成田駅",
    x: 8,
    y: 10,
    panelZh: "成田站前广场。电车与巴士的出发点，冒险从这里开始。（原型面板）",
    panelJa: "成田駅前広場。電車とバスの出発点。（プロトタイプ）",
  },
  {
    id: "omotesando",
    nameZh: "新胜寺表参道",
    nameJa: "新勝寺表参道",
    x: 16,
    y: 8,
    panelZh: "通往成田山新胜寺的表参道，两侧是老铺与鳗鱼店，往北到山门。（原型面板）",
    panelJa: "成田山新勝寺へ続く表参道。老舗とうなぎ屋が並ぶ。（プロトタイプ）",
  },
  {
    id: "airport",
    nameZh: "成田机场",
    nameJa: "成田空港",
    x: 23,
    y: 10,
    panelZh: "往东到成田机场。送机、接机与远行的出发点。（原型面板）",
    panelJa: "東へ進むと成田空港。旅の出発点。（プロトタイプ）",
  },
  {
    id: "home",
    nameZh: "桥贺台",
    nameJa: "橋賀台",
    x: 4,
    y: 15,
    panelZh: "桥贺台一带，成田南侧的住宅区。从这里可以回到主页。（原型面板）",
    panelJa: "橋賀台のあたり、成田南側の住宅地。ここからホームに戻れる。（プロトタイプ）",
    href: "/",
    hrefLabelZh: "回主页",
  },
  {
    id: "aeon-town",
    nameZh: "AEON TOWN",
    nameJa: "イオンタウン",
    x: 7,
    y: 14,
    panelZh: "桥贺台旁边的 AEON TOWN，日常采购与吃饭的地方。（原型面板）",
    panelJa: "橋賀台のそばのイオンタウン。買い物と食事の場所。（プロトタイプ）",
  },
  {
    id: "kozu-no-mori",
    nameZh: "公津の杜",
    nameJa: "公津の杜",
    x: 2,
    y: 7,
    panelZh: "公津の杜站一带，往西的生活圈。（原型面板）",
    panelJa: "公津の杜駅のあたり、西側の生活圏。（プロトタイプ）",
  },
  {
    id: "naritasan-park",
    nameZh: "成田山公园",
    nameJa: "成田山公園",
    x: 20,
    y: 4,
    panelZh: "成田山公园，寺后散步看池塘与林木的地方。（原型面板）",
    panelJa: "成田山公園。池と木々を眺めて散歩できる。（プロトタイプ）",
  },
]

export function inBounds(x: number, y: number): boolean {
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    x >= 0 &&
    y >= 0 &&
    x < MAP_W &&
    y < MAP_H
  )
}

export function tileAt(x: number, y: number): string | null {
  return inBounds(x, y) ? MAP_ROWS[y][x] : null
}

export function isWalkable(x: number, y: number): boolean {
  const t = tileAt(x, y)
  return t !== null && WALKABLE.has(t)
}

export function landmarkAt(x: number, y: number): Landmark | null {
  return LANDMARKS.find((l) => l.x === x && l.y === y) ?? null
}

const DIRS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
]

/**
 * Breadth-first shortest path over walkable tiles (4-directional, so the
 * hero can never cut corners through walls, water or hills).
 * Returns steps excluding `from`, including `to`; [] when already there;
 * null when either end is blocked/out of bounds or no route exists.
 */
export function findPath(from: Point, to: Point): Point[] | null {
  if (!isWalkable(from.x, from.y) || !isWalkable(to.x, to.y)) return null
  if (from.x === to.x && from.y === to.y) return []
  const key = (p: Point) => p.y * MAP_W + p.x
  const prev = new Map<number, Point>()
  const seen = new Set<number>([key(from)])
  const queue: Point[] = [from]
  while (queue.length) {
    const cur = queue.shift() as Point
    for (const d of DIRS) {
      const next = { x: cur.x + d.x, y: cur.y + d.y }
      if (!isWalkable(next.x, next.y) || seen.has(key(next))) continue
      seen.add(key(next))
      prev.set(key(next), cur)
      if (next.x === to.x && next.y === to.y) {
        const path: Point[] = [next]
        let step = cur
        while (!(step.x === from.x && step.y === from.y)) {
          path.unshift(step)
          step = prev.get(key(step)) as Point
        }
        return path
      }
      queue.push(next)
    }
  }
  return null
}

/** Nearest walkable tile within `radius` (Manhattan), or null. */
export function nearestWalkable(
  x: number,
  y: number,
  radius: number = SNAP_RADIUS,
): Point | null {
  if (!Number.isInteger(x) || !Number.isInteger(y)) return null
  let best: Point | null = null
  let bestDist = Infinity
  for (let cy = y - radius; cy <= y + radius; cy++) {
    for (let cx = x - radius; cx <= x + radius; cx++) {
      const dist = Math.abs(cx - x) + Math.abs(cy - y)
      if (dist > radius || dist >= bestDist) continue
      if (!isWalkable(cx, cy)) continue
      best = { x: cx, y: cy }
      bestDist = dist
    }
  }
  return best
}

export type Destination =
  | {
      kind: "path"
      /** Steps to walk (may be empty when already at the target). */
      path: Point[]
      target: Point
      /** True when the clicked tile was blocked and we snapped nearby. */
      redirected: boolean
      landmark: Landmark | null
    }
  | { kind: "blocked"; reason: "out-of-bounds" | "no-nearby-tile" | "unreachable" }

/**
 * Resolve a map click: walkable tile -> path straight there; blocked tile
 * -> path to the nearest walkable tile within SNAP_RADIUS (with a hint);
 * otherwise no movement at all.
 */
export function resolveDestination(from: Point, click: Point): Destination {
  if (!inBounds(click.x, click.y)) return { kind: "blocked", reason: "out-of-bounds" }
  const redirected = !isWalkable(click.x, click.y)
  const target = redirected ? nearestWalkable(click.x, click.y) : click
  if (!target) return { kind: "blocked", reason: "no-nearby-tile" }
  const path = findPath(from, target)
  if (!path) return { kind: "blocked", reason: "unreachable" }
  return {
    kind: "path",
    path,
    target,
    redirected,
    landmark: landmarkAt(target.x, target.y),
  }
}

/**
 * Motuan the cat follows one tile behind the hero: given the hero's recent
 * positions (oldest first, last = current), Motuan stands on the previous
 * tile, or beside the start before the hero has moved.
 */
export function companionPosition(history: readonly Point[]): Point {
  if (history.length >= 2) return history[history.length - 2]
  const here = history[0] ?? START
  const beside = { x: here.x - 1, y: here.y }
  return isWalkable(beside.x, beside.y) ? beside : here
}

// Released scene destinations, distinct from the old 24x16 prototype.
// IDs stay stable so later artwork can add new locations without changing the controller.
export type SceneTheme=1|2|3|4|5
export const SCENE_DESTINATIONS=[
 {id:"residential",theme:1,nameZh:"住宅区",nameJa:"住宅街",image:"/dawn.webp",music:"home"},
 {id:"airport",theme:2,nameZh:"机场外周",nameJa:"空港外周",image:"/day.webp",music:"airport"},
 {id:"station",theme:3,nameZh:"成田站前",nameJa:"成田駅前",image:"/sunset.webp",music:"station"},
 {id:"convenience",theme:4,nameZh:"便利店",nameJa:"コンビニ",image:"/dusk.webp",music:"convenience"},
 {id:"omotesando",theme:5,nameZh:"表参道",nameJa:"表参道",image:"/midnight.webp",music:"omotesando"}
] as const
export type SceneDestination=typeof SCENE_DESTINATIONS[number]
export function sceneDestination(id:unknown){
 return SCENE_DESTINATIONS.find(scene=>scene.id===id)??null
}
export function sceneForTheme(theme:number){
 return SCENE_DESTINATIONS.find(scene=>scene.theme===theme)??null
}
export type SceneMapArt={src:string;width:number;height:number;anchors:Partial<Record<SceneDestination["id"],Point>>}
export function validSceneMapArt(art:SceneMapArt|null):art is SceneMapArt{
 if(!art||!/^\/map-art\/[a-z0-9-]+\.webp$/.test(art.src)||!Number.isFinite(art.width)||!Number.isFinite(art.height)||art.width<=0||art.height<=0)return false
 return SCENE_DESTINATIONS.every(({id})=>{const p=art.anchors[id];return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=.05&&p.x<=.95&&p.y>=.05&&p.y<=.95})
}

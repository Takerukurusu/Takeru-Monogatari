// 16 × 16 HUD sprites. Each path batches one palette color on the integer grid.
const palette = {"k":"#07152E","b":"#926034","o":"#D68C36","g":"#E6BD62","w":"#FFF1BB","r":"#F26554","t":"#357398","a":"#81E1E6"} as const
export const lifeIcons = ["profile","milestone","people","vinyl","calendar","map","save","watch"] as const
type LifeName = typeof lifeIcons[number]
export const lifeMenu: Partial<Record<number,LifeName>> = {
  4:"milestone", 8:"watch", 9:"vinyl", 10:"people", 11:"map", 12:"calendar", 13:"save",
}
const sprites: Record<LifeName, Partial<Record<keyof typeof palette,string>>> = {
  profile: {
    w: "M2 1h5v1h-5zM1 2h1v12h-1zM7 2h1v1h-1zM5 4h8v1h-8zM4 5h2v2h-2zM8 5h3v2h-3zM12 5h1v3h-1zM11 6h1v1h-1zM4 7h1v1h-1zM9 7h1v1h-1zM3 9h1v4h-1zM7 11h4v1h-4z",
    g: "M2 2h5v1h-5zM2 3h1v11h-1zM7 3h7v1h-7zM13 4h1v9h-1zM3 8h10v1h-10zM14 8h2v1h-2zM4 9h9v1h-9zM14 9h1v4h-1zM4 10h2v3h-2zM12 10h1v3h-1z",
    o: "M3 3h4v1h-4zM3 4h2v1h-2zM3 5h1v3h-1zM15 9h1v4h-1zM3 13h12v1h-12z",
    t: "M6 5h2v3h-2zM5 7h1v1h-1zM8 7h1v1h-1z",
    b: "M11 5h1v1h-1zM10 7h2v1h-2zM6 10h6v1h-6zM6 11h1v2h-1zM11 11h1v2h-1zM7 12h4v1h-4zM15 13h1v1h-1zM2 14h13v1h-13z",
  },
  milestone: {
    w: "M7 0h1v9h-1zM6 6h1v2h-1zM8 6h1v2h-1zM5 7h1v2h-1zM9 7h1v2h-1zM4 8h1v2h-1zM10 8h1v2h-1zM13 8h1v2h-1zM3 9h1v2h-1zM11 9h2v2h-2zM14 9h1v1h-1zM2 10h1v2h-1zM15 10h1v1h-1zM1 12h1v1h-1zM0 13h1v1h-1z",
    r: "M8 1h5v1h-5zM8 2h1v3h-1zM11 2h3v2h-3zM9 3h2v2h-2zM14 3h1v1h-1z",
    o: "M9 2h2v1h-2z",
    a: "M6 8h1v2h-1zM5 9h1v1h-1zM4 10h1v2h-1zM13 10h1v3h-1zM3 11h1v2h-1zM12 11h1v2h-1zM2 12h1v2h-1zM1 13h1v1h-1zM11 13h1v1h-1z",
    t: "M8 8h1v2h-1zM7 9h1v2h-1zM9 9h1v5h-1zM5 10h2v1h-2zM10 10h1v4h-1zM14 10h1v4h-1zM5 11h1v3h-1zM11 11h1v2h-1zM15 11h1v2h-1zM4 12h1v2h-1zM8 12h1v2h-1zM3 13h1v1h-1zM7 13h1v1h-1zM12 13h2v1h-2z",
    k: "M8 10h1v2h-1zM6 11h2v2h-2zM6 13h1v1h-1z",
    b: "M15 13h1v2h-1zM1 15h14v1h-14z",
    g: "M0 14h15v1h-15z",
  },
  people: {
    g: "M3 1h3v1h-3zM2 2h1v1h-1zM4 2h3v4h-3zM1 3h1v3h-1zM3 3h1v4h-1zM2 5h1v2h-1zM4 6h2v1h-2zM2 9h5v1h-5zM1 10h1v1h-1zM3 10h4v4h-4zM0 11h1v3h-1zM2 11h1v3h-1zM7 11h1v3h-1zM1 13h1v1h-1z",
    a: "M11 1h3v1h-3zM10 2h1v1h-1zM12 2h2v4h-2zM9 3h1v3h-1zM11 3h1v4h-1zM10 5h1v2h-1zM12 6h1v1h-1zM10 9h5v1h-5zM9 10h1v4h-1zM11 10h4v4h-4zM10 13h1v1h-1z",
    w: "M3 2h1v1h-1zM11 2h1v1h-1zM2 3h1v2h-1zM10 3h1v2h-1zM2 10h1v1h-1zM10 10h1v3h-1zM1 11h1v2h-1z",
    t: "M14 2h1v5h-1zM15 3h1v3h-1zM13 6h1v2h-1zM11 7h2v1h-2zM15 10h1v4h-1zM10 14h5v1h-5z",
    o: "M7 3h1v3h-1zM6 6h1v1h-1zM3 7h3v1h-3zM7 10h1v1h-1zM8 11h1v3h-1z",
    b: "M1 14h6v1h-6z",
  },
  vinyl: {
    g: "M5 0h6v1h-6zM3 1h2v1h-2zM11 1h2v1h-2zM2 2h1v1h-1zM13 2h1v1h-1zM1 3h1v2h-1zM14 3h1v2h-1zM7 4h2v1h-2zM0 5h1v6h-1zM5 5h1v1h-1zM10 5h1v1h-1zM15 5h1v6h-1zM5 10h1v1h-1zM10 10h1v1h-1zM1 11h1v2h-1zM7 11h2v1h-2zM14 11h1v2h-1zM2 13h1v1h-1zM13 13h1v1h-1zM3 14h2v1h-2zM11 14h2v1h-2zM5 15h6v1h-6z",
    k: "M5 1h6v1h-6zM3 2h2v1h-2zM7 2h6v1h-6zM2 3h2v1h-2zM6 3h3v1h-3zM11 3h3v1h-3zM2 4h1v2h-1zM5 4h2v1h-2zM9 4h2v1h-2zM13 4h1v2h-1zM1 5h1v6h-1zM4 5h1v6h-1zM11 5h2v5h-2zM3 6h1v4h-1zM14 6h1v5h-1zM2 7h1v2h-1zM7 7h2v2h-2zM13 7h1v2h-1zM2 10h1v3h-1zM11 10h1v1h-1zM13 10h1v3h-1zM5 11h2v1h-2zM9 11h2v1h-2zM3 12h2v2h-2zM7 12h3v1h-3zM12 12h1v2h-1zM5 13h4v2h-4zM11 13h1v1h-1zM9 14h2v1h-2z",
    t: "M5 2h2v1h-2zM4 3h2v1h-2zM9 3h2v1h-2zM3 4h2v1h-2zM11 4h2v1h-2zM3 5h1v1h-1zM14 5h1v1h-1zM2 6h1v1h-1zM13 6h1v1h-1zM2 9h1v1h-1zM13 9h1v1h-1zM3 10h1v2h-1zM12 10h1v2h-1zM4 11h1v1h-1zM11 11h1v2h-1zM5 12h2v1h-2zM10 12h1v2h-1zM9 13h1v1h-1z",
    r: "M6 5h4v2h-4zM5 6h1v4h-1zM10 6h1v4h-1zM6 7h1v4h-1zM9 7h1v4h-1zM7 9h2v2h-2z",
  },
  calendar: {
    w: "M3 1h2v1h-2zM11 1h2v1h-2zM1 6h14v1h-14zM1 7h2v6h-2zM5 7h1v6h-1zM8 7h1v6h-1zM11 7h1v6h-1zM14 7h1v3h-1zM3 9h2v1h-2zM6 9h2v1h-2zM9 9h2v1h-2zM12 9h2v1h-2zM3 12h2v1h-2zM6 12h2v1h-2zM9 12h2v1h-2z",
    r: "M1 2h2v2h-2zM5 2h6v2h-6zM13 2h2v2h-2zM0 3h1v3h-1zM15 3h1v3h-1zM12 7h2v2h-2z",
    k: "M3 2h1v2h-1zM11 2h1v2h-1z",
    g: "M4 2h1v2h-1zM12 2h1v2h-1zM0 6h1v7h-1zM15 6h1v4h-1zM12 10h3v1h-3zM12 11h2v1h-2zM12 12h1v1h-1zM1 13h11v1h-11z",
    o: "M1 4h14v1h-14zM15 10h1v1h-1zM0 13h1v1h-1z",
    b: "M1 5h14v1h-14zM14 11h1v1h-1zM13 12h1v1h-1zM12 13h1v1h-1zM1 14h11v1h-11z",
    t: "M3 7h2v2h-2zM6 7h2v2h-2zM9 7h2v2h-2zM3 10h2v2h-2zM6 10h2v2h-2zM9 10h2v2h-2z",
  },
  map: {
    r: "M10 0h3v1h-3zM9 1h2v1h-2zM12 1h2v1h-2zM9 2h1v2h-1zM13 2h1v2h-1zM10 3h1v2h-1zM12 3h1v2h-1zM11 4h1v3h-1zM4 8h1v2h-1zM6 8h1v2h-1zM8 8h2v1h-2zM12 9h1v1h-1z",
    w: "M11 1h1v1h-1zM10 2h1v1h-1zM12 2h1v1h-1zM3 3h2v2h-2zM11 3h1v1h-1zM2 4h1v4h-1zM1 5h1v8h-1zM3 5h1v1h-1zM8 5h3v2h-3zM12 5h2v4h-2zM8 7h2v1h-2zM8 9h2v5h-2zM13 9h1v3h-1zM2 10h1v3h-1zM12 10h1v2h-1zM3 11h1v1h-1z",
    g: "M3 2h3v1h-3zM2 3h1v1h-1zM5 3h3v1h-3zM1 4h1v1h-1zM5 4h1v11h-1zM7 4h3v1h-3zM13 4h2v1h-2zM0 5h1v9h-1zM7 5h1v10h-1zM14 5h1v9h-1zM10 7h1v7h-1zM3 12h2v1h-2zM12 12h2v1h-2zM1 13h2v1h-2zM11 13h1v1h-1zM8 14h2v1h-2zM6 15h1v1h-1z",
    k: "M11 2h1v1h-1z",
    b: "M6 4h1v4h-1zM11 7h1v6h-1zM6 10h1v5h-1z",
    a: "M4 5h1v3h-1zM3 6h1v5h-1zM2 8h1v2h-1zM4 10h1v2h-1z",
  },
  save: {
    g: "M1 1h3v1h-3zM10 1h3v1h-3zM0 2h1v12h-1zM2 2h2v4h-2zM10 2h1v4h-1zM12 2h2v1h-2zM13 3h2v1h-2zM14 4h1v10h-1zM5 5h5v1h-5zM3 7h10v1h-10zM3 8h1v6h-1zM12 8h1v6h-1zM1 13h2v1h-2zM4 13h8v1h-8zM13 13h1v1h-1z",
    w: "M4 1h6v1h-6zM1 2h1v1h-1zM4 2h1v4h-1zM7 2h2v3h-2zM4 8h8v1h-8zM4 9h1v4h-1zM11 9h1v4h-1zM5 10h6v1h-6zM5 12h4v1h-4z",
    b: "M5 2h2v3h-2zM9 2h1v3h-1zM5 9h6v1h-6zM5 11h4v1h-4zM1 14h13v1h-13z",
    t: "M11 2h1v5h-1zM12 3h1v4h-1zM13 4h1v9h-1zM2 6h9v1h-9zM2 7h1v6h-1z",
    a: "M1 3h1v10h-1z",
    r: "M9 11h2v2h-2z",
  },
  watch: {
    g: "M6 0h4v1h-4zM5 1h1v1h-1zM10 1h1v1h-1zM6 2h4v2h-4zM13 2h1v2h-1zM12 3h1v2h-1zM3 4h2v1h-2zM11 4h1v3h-1zM2 5h1v2h-1zM4 5h2v1h-2zM10 5h1v1h-1zM13 5h1v2h-1zM3 6h1v1h-1zM12 6h1v1h-1zM1 7h1v5h-1zM5 7h1v1h-1zM10 7h1v1h-1zM14 7h1v5h-1zM3 9h1v1h-1zM12 9h1v1h-1zM5 11h1v1h-1zM10 11h1v1h-1zM2 12h2v1h-2zM7 12h1v1h-1zM12 12h1v1h-1zM3 13h3v1h-3zM10 13h2v1h-2zM4 14h7v1h-7z",
    w: "M6 1h1v1h-1zM5 4h6v1h-6zM3 5h1v1h-1zM7 6h1v3h-1zM2 7h1v5h-1zM9 9h2v1h-2z",
    k: "M7 1h2v1h-2zM6 5h4v1h-4zM4 6h3v1h-3zM8 6h3v1h-3zM3 7h2v2h-2zM6 7h1v7h-1zM8 7h2v2h-2zM11 7h2v2h-2zM5 8h1v3h-1zM10 8h1v1h-1zM4 9h1v4h-1zM11 9h1v4h-1zM3 10h1v2h-1zM7 10h1v2h-1zM9 10h2v1h-2zM12 10h1v2h-1zM8 11h2v3h-2zM5 12h1v1h-1zM10 12h1v1h-1zM7 13h1v1h-1z",
    o: "M9 1h1v1h-1zM14 3h1v1h-1zM13 4h1v1h-1zM12 5h1v1h-1zM13 7h1v6h-1zM12 13h1v1h-1zM11 14h1v1h-1z",
    b: "M5 3h1v1h-1zM10 3h1v1h-1zM2 13h1v1h-1zM13 13h1v1h-1zM6 15h4v1h-4z",
    r: "M7 9h2v1h-2zM8 10h1v1h-1z",
  },
}

// Decorative only. The existing localized button label is the accessible name.
export function LifeIcon({name}:{name:LifeName}){
  const layers=sprites[name]
  return <svg aria-hidden="true" focusable="false" className="stamp" viewBox="0 0 16 16" shapeRendering="crispEdges">
    {(Object.keys(layers) as (keyof typeof palette)[]).map(key=>
      <path key={key} fill={palette[key]} d={layers[key]}/>
    )}
  </svg>
}

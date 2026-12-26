// 16 × 16 HUD sprites. Each path batches one palette color on the integer grid.
const palette = {"k":"#07152E","b":"#926034","o":"#D68C36","g":"#E6BD62","w":"#FFF1BB","r":"#F26554","t":"#357398","a":"#81E1E6"} as const
export const quickRecordIcons = ["quest","expense","fuel","mileage","memoir","photo"] as const
type RecordName = typeof quickRecordIcons[number]
const sprites: Record<RecordName, Partial<Record<keyof typeof palette,string>>> = {
  quest: {
    w: "M2 1h12v1h-12zM1 2h1v2h-1zM3 3h9v1h-9zM4 4h8v1h-8zM4 5h6v1h-6zM11 5h1v5h-1zM4 6h2v4h-2zM7 6h2v1h-2zM10 7h1v3h-1zM6 8h1v2h-1zM9 8h1v2h-1zM7 9h2v1h-2zM4 10h1v2h-1zM5 11h4v1h-4zM1 12h1v2h-1zM11 12h1v1h-1z",
    g: "M2 2h12v1h-12zM2 3h1v1h-1zM12 3h1v1h-1zM3 4h1v9h-1zM10 11h1v1h-1zM2 12h1v1h-1zM4 12h5v1h-5zM2 14h7v1h-7z",
    b: "M14 2h1v2h-1zM13 3h1v1h-1zM2 4h1v8h-1zM12 4h1v6h-1zM5 10h4v1h-4zM2 13h7v1h-7zM10 14h1v1h-1zM12 14h1v1h-1z",
    k: "M10 5h1v2h-1zM6 6h1v2h-1zM9 6h1v2h-1zM7 7h2v2h-2z",
    r: "M10 10h3v1h-3zM9 11h1v5h-1zM11 11h3v1h-3zM10 12h1v2h-1zM12 12h2v2h-2zM11 13h1v2h-1zM13 14h1v1h-1zM12 15h1v1h-1z",
  },
  expense: {
    w: "M6 1h5v1h-5zM4 2h2v1h-2zM3 3h1v1h-1zM2 4h1v2h-1zM1 6h1v5h-1zM2 11h1v1h-1z",
    g: "M6 2h6v2h-6zM4 3h2v1h-2zM12 3h1v1h-1zM3 4h1v3h-1zM13 4h1v3h-1zM2 6h1v5h-1zM14 6h1v5h-1zM3 10h1v3h-1zM13 10h1v3h-1zM4 12h7v1h-7zM12 12h1v2h-1zM4 13h2v1h-2zM11 13h1v1h-1zM6 14h5v1h-5z",
    o: "M12 2h1v1h-1zM13 3h1v1h-1zM6 4h3v1h-3zM11 4h1v1h-1zM14 4h1v1h-1zM4 5h1v2h-1zM7 5h1v1h-1zM10 5h1v2h-1zM12 5h1v7h-1zM5 6h1v1h-1zM9 6h1v1h-1zM11 7h1v1h-1zM4 8h3v1h-3zM8 8h3v1h-3zM11 9h1v1h-1zM4 10h3v2h-3zM8 10h3v2h-3zM11 11h1v1h-1zM14 11h1v1h-1zM13 13h1v1h-1z",
    k: "M4 4h2v1h-2zM9 4h2v1h-2zM5 5h2v1h-2zM8 5h2v1h-2zM6 6h3v2h-3zM4 7h2v1h-2zM9 7h2v1h-2zM7 8h1v4h-1zM4 9h3v1h-3zM8 9h3v1h-3z",
    b: "M12 4h1v1h-1zM11 5h1v2h-1zM14 5h1v1h-1zM15 6h1v5h-1zM3 7h1v3h-1zM13 7h1v3h-1zM11 8h1v1h-1zM11 10h1v1h-1zM2 12h1v1h-1zM11 12h1v1h-1zM14 12h1v1h-1zM3 13h1v1h-1zM6 13h5v1h-5zM4 14h2v1h-2zM11 14h2v1h-2zM6 15h5v1h-5z",
  },
  fuel: {
    w: "M2 1h7v1h-7zM1 2h1v11h-1zM3 4h1v2h-1zM5 8h1v3h-1zM4 9h1v3h-1zM6 9h1v1h-1zM3 10h1v2h-1zM7 10h1v1h-1zM0 14h2v1h-2z",
    r: "M2 2h7v1h-7zM2 3h1v10h-1zM8 3h1v5h-1zM3 7h5v1h-5zM3 8h2v1h-2zM6 8h2v1h-2zM3 9h1v1h-1zM7 9h1v1h-1zM3 12h1v1h-1zM7 12h1v1h-1z",
    o: "M9 2h1v11h-1zM8 8h1v5h-1z",
    g: "M12 2h1v2h-1zM13 3h1v3h-1zM14 4h1v8h-1zM10 6h3v1h-3zM12 7h1v5h-1zM6 10h1v3h-1zM5 11h1v2h-1zM7 11h1v1h-1zM13 11h1v1h-1zM4 12h1v1h-1zM1 13h1v1h-1zM8 13h1v2h-1zM2 14h6v1h-6zM9 14h2v1h-2z",
    k: "M3 3h5v1h-5zM13 8h1v3h-1z",
    a: "M4 4h3v2h-3z",
    t: "M7 4h1v3h-1zM3 6h4v1h-4z",
    b: "M13 12h1v1h-1zM2 13h6v1h-6zM9 13h1v1h-1zM0 15h11v1h-11z",
  },
  mileage: {
    w: "M5 1h6v1h-6zM3 2h2v1h-2zM2 3h1v1h-1zM1 4h1v2h-1zM0 6h1v4h-1zM7 9h1v1h-1zM5 12h2v1h-2zM9 12h2v1h-2z",
    g: "M5 2h8v1h-8zM3 3h2v1h-2zM12 3h2v1h-2zM2 4h1v2h-1zM14 4h1v8h-1zM1 6h1v6h-1zM15 6h1v4h-1zM7 8h1v1h-1zM6 9h1v1h-1zM8 9h1v1h-1zM7 10h1v1h-1zM2 12h2v1h-2zM13 12h1v1h-1zM3 13h2v1h-2zM11 13h2v1h-2zM5 14h6v1h-6z",
    b: "M5 3h1v1h-1zM11 3h1v1h-1zM3 4h1v1h-1zM13 4h1v1h-1zM5 13h6v1h-6z",
    k: "M6 3h5v1h-5zM4 4h3v1h-3zM9 4h4v1h-4zM3 5h1v3h-1zM5 5h2v1h-2zM9 5h2v1h-2zM12 5h2v1h-2zM2 6h1v2h-1zM6 6h4v1h-4zM13 6h1v2h-1zM4 7h5v1h-5zM11 7h2v1h-2zM5 8h2v1h-2zM10 8h2v2h-2zM2 9h4v1h-4zM9 9h1v3h-1zM12 9h2v2h-2zM2 10h2v1h-2zM5 10h2v2h-2zM8 10h1v2h-1zM10 10h1v2h-1zM2 11h1v1h-1zM4 11h1v2h-1zM7 11h1v1h-1zM11 11h1v2h-1zM13 11h1v1h-1zM12 12h1v1h-1z",
    t: "M7 4h1v2h-1zM4 5h1v1h-1zM11 5h1v1h-1zM5 6h1v1h-1zM10 6h1v1h-1zM2 8h1v1h-1zM13 8h1v1h-1zM3 11h1v1h-1zM12 11h1v1h-1z",
    a: "M8 4h1v2h-1zM4 6h1v1h-1zM12 6h1v1h-1zM3 8h2v1h-2zM12 8h1v1h-1zM4 10h1v1h-1zM11 10h1v1h-1zM7 12h2v1h-2z",
    r: "M11 6h1v1h-1zM9 7h2v1h-2zM8 8h2v1h-2z",
  },
  memoir: {
    w: "M13 0h1v1h-1zM12 1h1v1h-1zM14 1h1v1h-1zM13 2h1v1h-1zM2 3h4v2h-4zM6 4h1v5h-1zM10 4h3v2h-3zM2 5h1v6h-1zM5 5h1v4h-1zM9 5h1v7h-1zM3 6h2v1h-2zM12 6h1v6h-1zM10 7h2v1h-2zM3 8h2v3h-2zM10 9h2v3h-2z",
    g: "M13 1h1v1h-1zM2 2h4v1h-4zM1 3h1v9h-1zM6 3h2v1h-2zM10 3h3v1h-3zM7 4h3v1h-3zM13 4h2v1h-2zM8 5h1v9h-1zM13 5h1v8h-1zM2 11h3v1h-3zM4 12h1v1h-1zM9 12h4v1h-4z",
    b: "M0 4h1v8h-1zM3 5h2v1h-2zM7 5h1v9h-1zM14 5h2v7h-2zM10 6h2v1h-2zM3 7h2v1h-2zM10 8h2v1h-2zM1 12h3v1h-3zM14 12h1v1h-1zM4 13h1v1h-1zM9 13h5v1h-5z",
    r: "M5 9h2v5h-2zM5 14h1v1h-1zM7 14h1v1h-1z",
  },
  photo: {
    g: "M5 1h6v1h-6zM5 2h1v4h-1zM10 2h1v4h-1zM11 3h4v1h-4zM1 4h4v1h-4zM6 4h4v1h-4zM11 4h1v3h-1zM15 4h1v9h-1zM4 5h1v2h-1zM3 6h1v6h-1zM12 6h1v6h-1zM4 11h1v3h-1zM11 11h1v3h-1zM5 12h1v2h-1zM10 12h1v2h-1zM1 13h3v1h-3zM6 13h4v1h-4zM12 13h3v1h-3z",
    r: "M2 2h2v1h-2z",
    k: "M6 2h4v1h-4zM1 5h3v1h-3zM6 5h4v1h-4zM12 5h3v1h-3zM1 6h2v7h-2zM5 6h1v1h-1zM10 6h1v1h-1zM13 6h2v7h-2zM4 7h1v4h-1zM11 7h1v4h-1zM8 9h1v2h-1zM9 10h1v1h-1zM5 11h1v1h-1zM10 11h1v1h-1zM3 12h1v1h-1zM6 12h4v1h-4zM12 12h1v1h-1z",
    w: "M1 3h4v1h-4zM6 3h4v1h-4zM0 4h1v9h-1zM12 4h3v1h-3zM6 7h2v1h-2zM6 8h1v1h-1z",
    t: "M6 6h4v1h-4zM5 7h1v4h-1zM10 7h1v2h-1zM9 9h1v1h-1zM6 10h2v2h-2zM8 11h2v1h-2z",
    a: "M8 7h2v2h-2zM7 8h1v2h-1zM6 9h1v1h-1zM10 9h1v2h-1z",
    b: "M2 14h12v1h-12z",
  },
}

// Decorative only. The existing localized button label is the accessible name.
export function RecordIcon({name}:{name:RecordName}){
  const layers=sprites[name]
  return <svg aria-hidden="true" focusable="false" className="stamp" viewBox="0 0 16 16" shapeRendering="crispEdges">
    {(Object.keys(layers) as (keyof typeof palette)[]).map(key=>
      <path key={key} fill={palette[key]} d={layers[key]}/>
    )}
  </svg>
}

// Approved 6.6 time/season recipe, original art and lossless cropped alpha masks.
// v66-scene-lighting f5965554; cropped-masks 6d86530b.
export const ART_WIDTH=941,ART_HEIGHT=1672
export type Grade={scale:readonly number[];bias:readonly number[];mixGray?:number}
export const SEASON_GRADES={
  "spring": {
    "scale": [
      1.04,
      1.12,
      0.92
    ],
    "bias": [
      0.008,
      0.012,
      0.005
    ]
  },
  "summer": {
    "scale": [
      1,
      1,
      1
    ],
    "bias": [
      0,
      0,
      0
    ]
  },
  "autumn": {
    "scale": [
      1.34,
      0.8,
      0.7
    ],
    "bias": [
      0.05,
      0.005,
      0
    ]
  },
  "winter": {
    "mixGray": 0.48,
    "scale": [
      0.82,
      0.88,
      0.96
    ],
    "bias": [
      0.02,
      0.026,
      0.045
    ]
  }
} satisfies Record<string,Grade>
export const OUTDOOR_TIME={
  "dawn": {
    "scale": [
      1.02,
      0.96,
      0.96
    ],
    "bias": [
      0.026,
      0.012,
      0.018
    ]
  },
  "day": {
    "scale": [
      1,
      1,
      1
    ],
    "bias": [
      0,
      0,
      0
    ]
  },
  "dusk": {
    "scale": [
      0.91,
      0.74,
      0.7
    ],
    "bias": [
      0.03,
      0.012,
      0.026
    ]
  },
  "night": {
    "scale": [
      0.43,
      0.51,
      0.7
    ],
    "bias": [
      0.008,
      0.014,
      0.036
    ]
  }
} satisfies Record<string,Grade>
export const INDOOR_TIME={
  "dawn": {
    "scale": [
      1,
      1,
      1
    ],
    "bias": [
      0,
      0,
      0
    ]
  },
  "day": {
    "scale": [
      1,
      1,
      1
    ],
    "bias": [
      0,
      0,
      0
    ]
  },
  "dusk": {
    "scale": [
      1,
      1,
      1
    ],
    "bias": [
      0,
      0,
      0
    ]
  },
  "night": {
    "scale": [
      0.9,
      0.91,
      0.98
    ],
    "bias": [
      0.012,
      0.012,
      0.022
    ]
  }
} satisfies Record<string,Grade>
export const FOLIAGE_MASKS=[
  {
    "id": "residential",
    "src": "/scene-climate/residential-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      504
    ],
    "dimensions": [
      292,
      332
    ]
  },
  {
    "id": "airport",
    "src": "/scene-climate/airport-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      631
    ],
    "dimensions": [
      941,
      322
    ]
  },
  {
    "id": "station",
    "src": "/scene-climate/station-foliage-mask-cropped-v1.webp",
    "offset": [
      58,
      872
    ],
    "dimensions": [
      702,
      116
    ]
  },
  {
    "id": "convenience",
    "src": "/scene-climate/convenience-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      624
    ],
    "dimensions": [
      499,
      262
    ]
  },
  {
    "id": "omotesando",
    "src": "/scene-climate/omotesando-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      318
    ],
    "dimensions": [
      941,
      786
    ]
  },
  {
    "id": "naritasan-main-hall",
    "src": "/scene-climate/naritasan-main-hall-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      184
    ],
    "dimensions": [
      941,
      936
    ]
  },
  {
    "id": "narita-city-hall",
    "src": "/scene-climate/narita-city-hall-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      345
    ],
    "dimensions": [
      941,
      792
    ]
  },
  {
    "id": "soyora-narita-newtown",
    "src": "/scene-climate/soyora-narita-newtown-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      346
    ],
    "dimensions": [
      941,
      841
    ]
  },
  {
    "id": "kozunomori-station-plaza",
    "src": "/scene-climate/kozunomori-station-plaza-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      462
    ],
    "dimensions": [
      941,
      675
    ]
  },
  {
    "id": "naritasan-park",
    "src": "/scene-climate/naritasan-park-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      67
    ],
    "dimensions": [
      932,
      1220
    ]
  },
  {
    "id": "higashi-narita-entrance",
    "src": "/scene-climate/higashi-narita-entrance-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      655
    ],
    "dimensions": [
      941,
      499
    ]
  },
  {
    "id": "narita-airport-t1-observation",
    "src": "/scene-climate/narita-airport-t1-observation-foliage-mask-cropped-v1.webp",
    "offset": [
      0,
      362
    ],
    "dimensions": [
      932,
      785
    ]
  }
] as const
const legacyIds=["residential","airport","station","convenience","omotesando"] as const
const neutralIds=new Set(["station","convenience","omotesando"])
export function maskFor(id:unknown){return FOLIAGE_MASKS.find(m=>m.id===id)??null}
export function phaseName(phase:number){return phase===1?"dawn":phase===2?"day":phase===5?"night":"dusk"}
export function gradeForHour(phase:number,cover:string){return (cover==="indoor"?INDOOR_TIME:OUTDOOR_TIME)[phaseName(phase)]}
export function gradeForSeason(season:number){return season===1?SEASON_GRADES.spring:season===2?SEASON_GRADES.summer:season===3?SEASON_GRADES.winter:SEASON_GRADES.autumn}
export function legacyClimate(location:number,phase:number,original:string){
 const id=legacyIds[location-1]??"residential",neutral=neutralIds.has(id)&&phase!==location
 return {id,neutral,source:neutral?"/scene-climate/"+id+"-day-neutral-v1.webp":original,time:neutral?gradeForHour(phase,"outdoor"):null}
}
export function matrixForGrade(grade:Grade){
 const g=grade.mixGray??0,lum=[.299,.587,.114]
 const rgb=Array.from({length:3},(_,row)=>[...Array.from({length:3},(_,col)=>grade.scale[row]*((row===col?1-g:0)+g*lum[col])),0,grade.bias[row]])
 return [...rgb,[0,0,0,1,0]].flat().map(v=>Number(v.toFixed(6))).join(" ")
}
export function sceneCover(width:number,height:number,vertical=.53){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null
 const scale=Math.max(width/ART_WIDTH,height/ART_HEIGHT),w=ART_WIDTH*scale,h=ART_HEIGHT*scale
 // Same cover transform as original .land and approved NavMesh/Pixi pilot.
 return {scale,width:w,height:h,left:(width-w)*.5,top:(height-h)*vertical}
}

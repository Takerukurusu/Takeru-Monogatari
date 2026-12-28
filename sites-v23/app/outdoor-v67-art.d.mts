type Spec={src:string;cell:number[];cols:number;anchor:number[];height:number}
export function outdoorV67Spec(id:string):Spec|null
export function outdoorV67Frame(options:{id:string;facing:string;elapsedMs:number;idleMs?:number;isMoving?:boolean;motion?:boolean;visible?:boolean;codeForm?:boolean;available?:boolean}):{spec:Spec;frame:number;kind:"blink"|"signature"|"move"|"idle"}|null

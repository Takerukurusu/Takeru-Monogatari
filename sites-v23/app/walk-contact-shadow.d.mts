export type ShadowShape={role:string;cx:number;cy:number;rx:number;ry:number;angle:number;alpha:number;color:number[]}
export function groundShadow(p:{actor:string;foot:{x:number;y:number};scale:number;cover:string;weather:string;phase:number;authoredCast?:readonly number[]|null;hovering?:boolean;lift?:number}):ShadowShape[]

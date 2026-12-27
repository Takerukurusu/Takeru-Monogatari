export const W:number,H:number;
export const PATCH:{x:number;y:number;w:number;h:number;feather:number};
export const WINDOWS:number[][][];
export function prepareAirport(source:HTMLImageElement,clean:HTMLImageElement):{source:HTMLImageElement;clean:HTMLCanvasElement;sprite:HTMLCanvasElement};
export function airportPose(elapsed:number):{x:number;y:number;scale:number;visible:boolean};
export function observationPose(elapsed:number):{x:number;y:number;scale:number;visible:boolean};
export class AmbientClock { elapsed:number; previous:number|null; update(now:number,enabled:boolean):number; }

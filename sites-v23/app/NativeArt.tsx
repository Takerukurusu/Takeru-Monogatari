import type {ComponentPropsWithoutRef} from "react"

// Keep native URLs, cookies, intrinsic dimensions and the existing pixel-art CSS.
// A remote image optimizer cannot forward the private media session.
export function NativeArt({alt,...props}:ComponentPropsWithoutRef<"img"> & {alt:string}){
 // eslint-disable-next-line @next/next/no-img-element -- native sprites and authenticated media
 return <img {...props} alt={alt}/>
}

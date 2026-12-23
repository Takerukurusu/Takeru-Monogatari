import type {ReactNode} from "react"
// One visual body: real sprite and code silhouette crossfade, never two cats.
// Decorative generated code glyphs are not data, traffic or executable code.
export function DigitalMotuan({children,enabled,className=""}:{children:ReactNode;enabled:boolean;className?:string}){
 return <span className={`digitalMotuan ${enabled?"digitalOn":""} ${className}`}><i className="digitalNormal">{children}</i><i className="digitalGlow" aria-hidden="true"><i className="digitalMask"><code>01 10 01 11 00 01 10 11 01 00 10 01 11 01 00 10 01 10 00 11 01 10 01 00 11 10 00 01 11 01</code></i><i className="digitalNodes"/></i></span>
}

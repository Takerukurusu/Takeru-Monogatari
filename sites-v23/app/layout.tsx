import "./globals.css"
import "./map-wall.css"
import "./a11y.css"
export const viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#07152e"}
export const metadata={manifest:"/manifest.webmanifest",icons:{icon:"/takeru-monogatari-192.png",apple:"/takeru-monogatari-180.png"},appleWebApp:{capable:true,title:"猛物語 6.7",statusBarStyle:"black-translucent"},title:"猛物語 6.7 · Takeru Monogatari",description:"猛物語 6.7 · Takeru Monogatari"}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><body>{children}</body></html>}


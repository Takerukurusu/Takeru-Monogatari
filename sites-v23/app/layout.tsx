import "./globals.css"
export const viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#07152e"}
export const metadata={manifest:"/manifest.webmanifest",icons:{icon:"/takeru-gatari-192.png",apple:"/takeru-gatari-180.png"},appleWebApp:{capable:true,title:"猛物語 6.0",statusBarStyle:"black-translucent"},title:"猛物語 6.0 · Takeru Gatari",description:"猛物語 6.0 · Takeru Gatari"}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><body>{children}</body></html>}

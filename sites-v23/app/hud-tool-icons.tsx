import {HudIcon,type HudIconName} from "./hud-icon"
import "./hud-icon.css"
// Preserve semantic button names and actions; only the decorative artwork changes.
const icon=(name:HudIconName)=>function ToolIcon(){return <HudIcon name={name}/>}
export const Save=icon("save"),Eye=icon("eye"),EyeOff=icon("eye-off"),Search=icon("search"),Settings=icon("settings"),Plus=icon("plus"),CalendarDays=icon("calendar"),CalendarPlus=icon("calendar"),X=icon("close"),Check=icon("check"),ChevronLeft=icon("left"),ChevronRight=icon("right"),ChevronDown=icon("down"),SlidersHorizontal=icon("sliders"),Flag=icon("flag"),Coins=icon("coins"),Clock=icon("clock"),CloudCheck=icon("cloud-check"),RefreshCw=icon("refresh"),TriangleAlert=icon("warning"),Languages=icon("language"),Volume2=icon("volume"),House=icon("home"),MapPin=icon("map-pin")

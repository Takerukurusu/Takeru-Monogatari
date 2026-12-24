import type {RoomArtwork} from "./room-art-logic"
// All positions use the shared portrait composition of the day/night art.
export const reviewedRoomArtwork:RoomArtwork={
 day:"/home/home-room-day.webp",night:"/home/home-room-night.webp",
 tabby:"/companion/rourou-sit-v5.webp",tabbyNap:"/companion/rourou-sleep-v5.webp",tabbyCurled:"/companion/rourou-curl-v5.webp",
 angel:"/home/ruanruan-angel.webp",memorial:"/home/memorial-corner.webp",aspect:1152/2048,
 tabbyBox:{x:.655,y:.72,w:.15,h:.105},napBox:{x:.66,y:.79,w:.18,h:.085},
 memorialBox:{x:.33,y:.385,w:.16,h:.085},angelBox:{x:.367,y:.315,w:.115,h:.082},
 visitorBox:{x:.145,y:.75,w:.20,h:.115},calendarBox:{x:.705,y:.24,w:.067,h:.058}
}

export const companionSideArt={tabby:"/companion/rourou-walk-side.webp",angel:"/companion/ruanruan-hover-side.webp"} as const

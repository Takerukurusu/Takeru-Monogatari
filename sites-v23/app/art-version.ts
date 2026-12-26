export const artUrl=(name:string)=>"/"+name+".webp?v="+(["closet","stride","crouch","action"].includes(name)?22:21)

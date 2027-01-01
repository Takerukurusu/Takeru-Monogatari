// 6.8 modular-wardrobe foundation: existing preset IDs stay stable.
// 0-7 are the original outfits, 8 is seasonal auto, 9 is the memory outfit.
// Garment slots/combinations build on these IDs later; art stays with Shiyin.
export const SEASONAL_OUTFIT=8
export const WARDROBE_PRESET_IDS=[0,1,2,3,4,5,6,7,9] as const
export function isWardrobeChoice(value:unknown):value is number{
 return typeof value==="number"&&Number.isInteger(value)&&value>=0&&value<=9
}
// A corrupted/legacy saved choice must not blank the wardrobe label or
// leave every button unpressed; fall back to seasonal auto (existing ID 8).
export function normalizeWardrobeChoice(value:unknown):number{
 return isWardrobeChoice(value)?value:SEASONAL_OUTFIT
}

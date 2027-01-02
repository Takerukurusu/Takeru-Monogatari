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
// Render path must agree with the wardrobe label: resolve through the same
// normalization, so a corrupted saved wear renders seasonal auto instead of
// a nonexistent outfit. Seasonal mapping unchanged (winter 5, spring 6,
// summer 7, autumn 1).
export function resolveOutfit(value:unknown,month:number):number{
 const choice=normalizeWardrobeChoice(value)
 return choice===SEASONAL_OUTFIT?month<3||month===12?5:month<6?6:month<10?7:1:choice
}

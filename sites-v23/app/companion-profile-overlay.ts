import {parseCompanionProfiles} from "./companion-profiles"
import type {BaselinePayload} from "./baseline-contract"
// Presentation-only adapter for the private, owner-checked source. No write,
// storage, identity change, or fallback to public/private fixtures.
export function withCompanionProfilePresentation(payload:BaselinePayload,input:unknown):BaselinePayload {
 const profiles=parseCompanionProfiles(input)
 if(!profiles||!payload.profilePresentation) return payload
 return {...payload,profilePresentation:{...payload.profilePresentation,companionProfiles:profiles}}
}

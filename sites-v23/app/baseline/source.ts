import type {BaselineSource} from "../baseline-response"

// Server route only. A private deployment may supply its own immutable source
// and explicit owner ID here; do not ever add those values to the public repo.
// No fallback to the demo fixture when private configuration is absent.
export function configuredBaseline():BaselineSource|null{return null}

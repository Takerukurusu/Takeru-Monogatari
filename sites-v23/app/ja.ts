// Japanese rows derived from whichever baseline the caller supplies
// (AS-01: no module-level seed import, so a private baseline injected
// at runtime never has to be baked into the static client bundle).
import type {Task} from "./data"
export const jaRowsFor=(tasks:Task[])=>tasks.map(t=>[t.jTitle,t.jNext,t.jNote])

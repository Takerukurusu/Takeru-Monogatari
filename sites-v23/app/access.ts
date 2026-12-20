// Compare a trusted platform identity with an independently provisioned owner.
export function permitted(actual:unknown,expected:unknown){
 return typeof expected==="string"&&expected.trim().length>0&&actual===expected
}

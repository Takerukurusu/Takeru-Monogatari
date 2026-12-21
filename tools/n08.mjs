// N08 performance: memo cache + debounce.
export function memo(fn){const c=new Map();return k=>{if(!c.has(k))c.set(k,fn(k));return c.get(k);};}
export function debounce(fn,ms){let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms);};}

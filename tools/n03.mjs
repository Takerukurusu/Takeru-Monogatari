// N03 inventory + shop data layer.
export function inventoryValue(items){return items.reduce((s,i)=>s+i.qty*i.price,0);}
export function lowStock(items,threshold=1){return items.filter(i=>i.qty<=threshold);}
export function cartTotal(cart){return cart.reduce((s,i)=>s+i.qty*i.price,0);}

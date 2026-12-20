// Offline operation queue prototype (labs only, synthetic data).
// FIFO with retry cap; the caller supplies the actual send function.
export function createQueue({send,maxRetry=3}={}){
 if(typeof send!=='function')throw new TypeError('send');
 const items=[];
 return Object.freeze({
  enqueue(op){items.push({op,tries:0});return items.length},
  size(){return items.length},
  async flush(){
   let sent=0;
   while(items.length){
    const head=items[0];
    try{await send(head.op);items.shift();sent++}
    catch{head.tries++;if(head.tries>maxRetry)throw Error('queue-blocked');break}
   }
   return sent;
  },
 });
}

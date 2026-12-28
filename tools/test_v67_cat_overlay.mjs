import test from 'node:test';
import assert from 'node:assert/strict';
import {outdoorV67Spec as spec,outdoorV67Frame as pick} from '../sites-v23/app/outdoor-v67-art.mjs';
let q={id:'rourou',facing:'right',elapsedMs:20,idleMs:1800,available:true};
test('each approved atlas spec has correct cell and anchor',()=>{
 assert.deepEqual(spec('motuan').cell,[192,208]);assert.deepEqual(spec('rourou').cell,[576,576]);assert.deepEqual(spec('ruanruan').cell,[576,576]);
 for(const id of ['motuan','rourou','ruanruan']){assert.equal(spec(id).cols,3);assert.equal(spec(id).anchor[0],.5);assert.ok(spec(id).anchor[1]>.90)}
 assert.equal(spec('unknown'),null)
});
test('ordinary cats retain existing motion and all front/rear frames',()=>{
 for(const id of ['motuan','rourou'])for(const facing of ['front','rear','left','right'])assert.equal(pick({...q,id,facing,isMoving:true}),null);
 for(const id of ['motuan','rourou'])for(const facing of ['front','rear'])assert.equal(pick({...q,id,facing}),null)
});
test('rourou sniffs then stretches, independent of mirror',()=>{
 for(const facing of ['left','right']){assert.equal(pick({...q,facing,idleMs:1799}),null);assert.equal(pick({...q,facing})?.frame,4);assert.equal(pick({...q,facing,idleMs:2399})?.frame,4);assert.equal(pick({...q,facing,idleMs:2400})?.frame,5);assert.equal(pick({...q,facing,idleMs:3199})?.frame,5);assert.equal(pick({...q,facing,idleMs:3200}),null)}
});
test('motuan independently lifts paw and briefly signals, no conflict with code form',()=>{
 assert.equal(pick({...q,id:'motuan'})?.frame,4);assert.equal(pick({...q,id:'motuan',idleMs:2400})?.frame,5);assert.equal(pick({...q,id:'motuan',idleMs:2800}),null);assert.equal(pick({...q,id:'motuan',codeForm:true}),null)
});
test('angel wings cycle 1/3/2/3 without side pose leaking into front or rear',()=>{
 for(const facing of ['left','right'])assert.deepEqual([0,150,300,450,600].map(elapsedMs=>pick({...q,id:'ruanruan',facing,elapsedMs,isMoving:true})?.frame),[1,3,2,3,1]);
 assert.equal(pick({...q,id:'ruanruan',facing:'rear'}),null);
 assert.equal(pick({...q,id:'ruanruan',facing:'front',elapsedMs:7574})?.frame,4);
 assert.equal(pick({...q,id:'ruanruan',facing:'front',elapsedMs:7575})?.frame,0);
 assert.equal(pick({...q,id:'ruanruan',facing:'front',elapsedMs:7685})?.frame,4)
});
test('missing assets, disabled motion, hidden scene, invalid clock all fall back',()=>{
 for(const id of ['motuan','rourou','ruanruan'])for(const opts of [{available:false},{motion:false},{visible:false},{elapsedMs:NaN},{elapsedMs:-1},{codeForm:true}])assert.equal(pick({...q,id,...opts}),null)
});

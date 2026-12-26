import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {MEMORY_ART,MEMORY_WALK,MEMORY_PET_PAIR,memoryFrame,memoryWalkFrame,memoryPetStyle} from '../sites-v23/app/outfit-nine.ts';
import {outfitEmoteUrl,outfitEmoteStyle} from '../sites-v23/app/outfit-motion.ts';
const sha=v=>createHash('sha256').update(v).digest('hex');
const sources={
 '/outfit9/outfit9-v13-closet.webp?v=2':'660ea0aa17dc3ce9b1399c24793ac23442ac2e52c2808c399e825fe428d6beb0',
 '/outfit9/outfit9-v13-stride.webp?v=2':'be97d3536adb4202fcb36607d30ddc55410ff2d53d645d69e1a096c8e30baa0a',
 '/outfit9/outfit9-v13-crouch.webp?v=2':'6c808932c96b5e704d4adbdf6195a0094a1fadcef37bff0f7dac8fde179e8259',
 '/outfit9/outfit9-walk6.webp?v=3':'104336d97f0d14687dd69878adab3e6b7443e2c6043ce3b3fce60814a49afc09',
 '/outfit9/outfit9-pet-crouch.webp?v=2':'6e03167f72d4f8511b92f6ba9966a7b70963c3058cdd7d0c1e1dd28357b6ec9b',
 '/outfit9/outfit9-pet-stroke.webp?v=2':'604b1228dda2714f509903163d7743590d972b2b94a0459fdb0544ae7d62cc7b',
 '/outfit-pass/outfit9-emotes.webp?v=2':'b7ebefd8be14a51bfdca567892ce7ed31794be3125adc068ed53eb2a179dee06'
};
test('all seven approved memory sprite files have exact SHA and new versioned URLs',()=>{
 const urls=[...Object.values(MEMORY_ART),MEMORY_WALK,...Object.values(MEMORY_PET_PAIR),outfitEmoteUrl(9)];
 assert.equal(urls.length,7);assert.deepEqual(new Set(urls),new Set(Object.keys(sources)));
 for(const url of urls)assert.equal(sha(readFileSync(new URL('../sites-v23/public'+url.split('?')[0],import.meta.url))),sources[url]);
});
test('all three independent poses use original behavior',()=>{for(const pose of Object.keys(MEMORY_ART))assert.deepEqual(memoryFrame(pose),{src:MEMORY_ART[pose],flip:false})});
test('six walking frames remain indexed correctly with exact new URL',()=>{for(let i=0;i<12;i++){const x=memoryWalkFrame(i);assert.equal(x.backgroundImage,'url('+MEMORY_WALK+')');assert.equal(x.backgroundSize,'600% 100%');assert.equal(x.backgroundPosition,(i%6)*20+'% 0%')}});
test('two composite Motuan interaction frames alternate, with no added partner logic',()=>{for(let i=0;i<12;i++){assert.equal(memoryPetStyle(i,true).backgroundImage,'url('+MEMORY_PET_PAIR[Math.floor(i/3)%2?'stroke':'crouch']+')');assert.equal(memoryPetStyle(i,false).backgroundImage,'url('+MEMORY_PET_PAIR.crouch+')')}});
test('changed outfit emote URLs are selectively invalidated, original blank stroke remains unused',()=>{assert.equal(outfitEmoteUrl(1),'/outfit-pass/outfit1-emotes.webp?v=3');for(const i of [0,2,3,4,5,6])assert.equal(outfitEmoteUrl(i),'/outfit-pass/outfit'+i+'-emotes.webp?v=2');for(const action of ['blink','yawn','rain'])assert.equal(outfitEmoteStyle(9,action).backgroundImage,'url('+outfitEmoteUrl(9)+')');assert.equal(outfitEmoteStyle(9,'stroke'),null)});
test('cache bumped and strict privacy filters retained',()=>{const s=readFileSync(new URL('../sites-v23/public/mou-sw.js',import.meta.url),'utf8');assert.match(s,/mou-art-takeru-monogatari-v65-3/);assert.match(s,/url\.origin!==location\.origin\|\|e\.request\.method!=="GET"\|\|url\.search\)return/);assert.match(s,/private\|no-store/);assert.ok(!s.includes('mou-art-takeru-monogatari-v65-2'))});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {artUrl} from '../sites-v23/app/art-version.ts';
import {streetArtUrls} from '../sites-v23/app/street-visibility.ts';
import {regularPassingUrl,outfitEmoteUrl,HELMET_WALK_PAIR} from '../sites-v23/app/outfit-motion.ts';
test('shared atlas cache keys match preload in all existing outfits',()=>{for(const n of [1,2,3,5,6]){const urls=streetArtUrls({suit:n,wear:n,space:0,legacy:true,memoryOutfit:9,memoryArt:{}});for(const f of ['closet','stride','crouch']){assert.equal(artUrl(f),'/'+f+'.webp?v=22');assert.ok(urls.includes(artUrl(f)))}}assert.equal(artUrl('action'),'/action.webp?v=22');for(const f of ['rider','board','pet','takeru'])assert.equal(artUrl(f),'/'+f+'.webp?v=21')});
test('only changed pass/emote asset versions advance',()=>{for(const n of [0,1,2,3])assert.equal(regularPassingUrl(n),'/outfit-pass/outfit'+n+'-pass.webp?v=2');for(const n of [5,6])assert.equal(regularPassingUrl(n),'/outfit-pass/outfit'+n+'-pass.webp?v=3');assert.equal(HELMET_WALK_PAIR.stride,'/outfit-pass/outfit4-stride-helmet.webp?v=3');for(const n of [0,2,3,4,5,6,9])assert.ok(outfitEmoteUrl(n).endsWith('v=2'));assert.ok(outfitEmoteUrl(1).endsWith('v=3'))});

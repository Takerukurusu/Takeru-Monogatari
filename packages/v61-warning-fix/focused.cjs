// Focused contracts; all values are invented. No real account, network, or app bootstrap.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const app=path.resolve(process.argv[2]);const read=f=>fs.readFileSync(path.join(app,f),'utf8')
const sources=['World.tsx','Chronicle.tsx','achievements.tsx','collection.tsx','garage.tsx','page.tsx','showcase.tsx','visual-postcard.tsx']
let count=0
for(const f of sources){const s=read(f);assert.match(s,/import SiteImage from "next\/image"/);assert.doesNotMatch(s,/<img\b/);for(const tag of s.matchAll(/<SiteImage\b[^>]*?\/>/g)){count++;assert.match(tag[0],/\bunoptimized\b/);assert.match(tag[0],/width=\{\d+\} height=\{\d+\}/);assert.match(tag[0],/loading="(?:eager|lazy)"/)}}
assert.equal(count,15)
const collection=read('collection.tsx');assert.equal([...collection.matchAll(/<SiteImage[^>]*?src=\{"\/media\?id="\+t.next\}/g)].length,3);assert.match(read('visual-postcard.tsx'),/<SiteImage unoptimized[^>]*src=\{preview\}/)
const search=read('search-calendar.tsx');assert.match(search,/role="combobox"\s+aria-autocomplete="list"\s+aria-controls="global-search-results"/);assert.match(search,/<div id="global-search-results" role="listbox"/)
const street=read('Street.tsx');assert.match(street,/useEffect\(\(\)=>\{currentMotor.current=motor\},\[motor\]\)/);assert.match(street,/volume=currentMotor.current[\s\S]*?\[ride,hidden,paused\]/);assert.match(street,/winContext.current=\{motion,ride,loading\}/);assert.match(street,/winContext.current;if\(win&&motion&&!ride&&!loading\)[\s\S]*?\[win\]/);assert.match(street,/\[motion,pose,ride,loading,freeze,space\]/)
const page=read('page.tsx');assert.match(page,/const modalOpen=!!edit\|\|report/);assert.match(page,/\[modalOpen\]/);assert.match(page,/\[ja,opts.motion\]/)
const map=read('mcp/route.ts').match(/maintenance\(all\)\.map\((\(\{[^}]+\}\)=>\(\{[^}]+\}\))\)/);assert.ok(map)
const sample={kind:2,from:100,last:'2032-01-01',target:200,due:'2032-02-01',left:100,days:31,alert:false,service:{private:'fixture'}};const {service,...expected}=sample;assert.deepEqual(Function('return '+map[1])()(sample),expected)
console.log('PASS 15 direct-image contracts, ARIA combobox, effect dependencies and MCP projection')

import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
let html=read('island.html')
for(const [tag,path] of Object.entries({ENGINE:'engine.mjs',COPY:'words.mjs',PASSPORT:'passport.mjs',SCENE:'scene.js',UI:'ui.js'})){
 html=html.replace('/*'+tag+'*/',()=>read(path).replaceAll('export ',''))
}
writeFileSync(process.argv[2]||'Takeru-North-Island.html',html)

// Run once exact pinned local project dependencies are installed. No requests are sent.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const project=path.resolve(process.argv[2]);const req=createRequire(path.join(project,'package.json'))
const React=req('react'),{renderToStaticMarkup}=req('react-dom/server')
const {default:Image}=await import(pathToFileURL(path.join(project,'node_modules/vinext/dist/shims/image.js')))
for(const [src,w,h,loading] of [['/media?id=fictional-fixture',1,1,'lazy'],['/media?id=fictional-fixture',1,1,'eager'],['data:image/png;base64,AA==',1080,1350,'eager'],['/takeru-title.webp',1200,400,'eager'],['/crest.svg',100,108,'eager']]){
 const html=renderToStaticMarkup(React.createElement(Image,{src,width:w,height:h,alt:'fixture',unoptimized:true,loading,style:{height:'auto'}}));assert.ok(html.includes(`src="${src}"`),html);assert.ok(html.includes(`loading="${loading}"`),html);assert.doesNotMatch(html,/\/_next\/image|srcset=/i)
}
console.log('PASS real vinext/React SSR: original URLs, data PNG, eager/lazy, no optimizer or srcset')

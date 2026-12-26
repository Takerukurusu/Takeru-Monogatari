const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const {gzipSync} = require("node:zlib")
const tool = require("node:module").createRequire(path.resolve(__dirname,"../browser-lab/package.json"))
const {buildSync} = tool("esbuild")
const {chromium,webkit} = tool("playwright")
const bundle = (contents,platform="browser") => buildSync({
  stdin:{contents,resolveDir:__dirname},platform,bundle:true,minify:true,write:false
}).outputFiles[0].text

function verifyMap(){
  const {sceneMapArt:art} = require("node:vm").runInNewContext(
    bundle('module.exports=require("../../sites-v23/app/scene-map-art.ts")',"node")+";module.exports",
    {module:{exports:{}}})
  const map = JSON.parse(fs.readFileSync(process.env.TILED_MAP || path.resolve(__dirname,"../../sites-v23/scripts/map/narita.tmj"),"utf8"))
  function extract(m){
    assert.ok(m.type==="map" && m.orientation==="orthogonal" && m.infinite===false)
    assert.equal(m.width*m.tilewidth,art.width)
    assert.equal(m.height*m.tileheight,art.height)
    assert.equal(m.layers.length,1)
    const [layer]=m.layers
    assert.ok(layer.type==="objectgroup" && layer.name==="anchors" && layer.visible)
    for(const key of ["x","y","offsetx","offsety"])assert.equal(layer[key]??0,0)
    const anchors={}
    for(const {name,x,y,point,visible} of layer.objects){
      assert.ok(point===true && visible && Object.hasOwn(art.anchors,name) && !Object.hasOwn(anchors,name))
      assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<art.width&&y>=0&&y<art.height)
      anchors[name]={x:x/art.width,y:y/art.height}
    }
    assert.equal(Object.keys(anchors).length,Object.keys(art.anchors).length)
    return anchors
  }
  assert.deepEqual(extract(map),JSON.parse(JSON.stringify(art.anchors)))
  for(const change of [a=>a.pop(),a=>a.push(a[0]),a=>a[0].x=-1,a=>a[0].name="unknown",a=>a[0].y=NaN]){
    const bad=structuredClone(map)
    change(bad.layers[0].objects)
    assert.throws(()=>extract(bad))
  }
  console.log("Tiled: five source anchors matched, five malformed maps rejected")
}

async function main(){
  verifyMap()
  const code=bundle('import "./pilots.js"')
  for(const [name,exp] of Object.entries({"dexie":"default","fuse.js":"default",howler:"Howl","pixi.js":"Application,Graphics"})){
    const js=bundle('import {'+exp.split(",").map((s,i)=>s+" as e"+i).join(",")+'} from "'+name+'";window.demo=['+exp.split(",").map((_,i)=>"e"+i)+']')
    console.log(name,gzipSync(js).length,"gzip bytes (isolated exports)")
  }
  const engine=process.env.BROWSER==="webkit"?webkit:chromium
  const browser=await engine.launch(engine===chromium&&process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})
  try{
    const page=await browser.newPage({serviceWorkers:"block"})
    const errors=[]
    page.on("pageerror",e=>errors.push(e.message))
    await page.route("**/*",r=>{
      if(r.request().url()==="https://fixture.invalid/" && r.request().isNavigationRequest())
        return r.fulfill({contentType:"text/html",body:"<!doctype html><button>Test</button>"})
      errors.push(r.request().url())
      return r.abort()
    })
    await page.goto("https://fixture.invalid/")
    await page.addScriptTag({content:code})
    await page.click("button")
    await page.waitForFunction(()=>window.outcome,null,{timeout:15000})
    const result=await page.evaluate(()=>window.outcome)
    console.log(engine.name(),browser.version(),result)
    assert.deepEqual(errors,[])
    assert.ok(result.ok,result.error)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

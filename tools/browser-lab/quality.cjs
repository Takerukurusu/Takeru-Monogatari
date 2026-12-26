const fs = require("node:fs")
const path = require("node:path")
const {PNG} = require("pngjs")
const pixelmatch = require("pixelmatch").default
const esbuild = require("esbuild")

// Keep exact PNG equality as the gate. Pixelmatch diagnoses all mismatches.
function compare(expected, actual, diffPath) {
  fs.rmSync(diffPath, {force:true})
  if (actual.equals(expected)) return {equal:true,pixels:0}
  const a = PNG.sync.read(expected), b = PNG.sync.read(actual)
  if(a.width !== b.width || a.height !== b.height) {
    return {equal:false,expected:[a.width,a.height],actual:[b.width,b.height]}
  }
  const {width,height}=a
  const output = new PNG({width,height})
  const pixels = pixelmatch(a.data,b.data,output.data,width,height,{
    threshold:0,includeAA:true,diffColor:[255,0,96],alpha:.25
  })
  if(pixels) fs.writeFileSync(diffPath,PNG.sync.write(output))
  return {equal:false,pixels}
}

// No analytics endpoint, attribution, navigation URLs, user IDs or raw entries.
function observer() {
  return esbuild.buildSync({
    stdin:{resolveDir:__dirname,contents:`
      import {onCLS,onLCP,onINP} from "web-vitals"
      const types=window.PerformanceObserver?.supportedEntryTypes||[]
      const stats=window.labMetrics={}
      for(const [key,kind,listen] of [
        ["CLS","layout-shift",onCLS],["LCP","largest-contentful-paint",onLCP],["INP","event",onINP]
      ]){
        stats[key]={status:types.includes(kind)?"pending":"unsupported",value:null}
        if(types.includes(kind))listen(m=>{
          if(Number.isFinite(m.value))stats[key]={status:"observed",value:m.value}
        },{reportAllChanges:true})
      }
    `},bundle:true,write:false,minify:true,format:"iife"
  }).outputFiles[0].text
}
function writeReport(out, report) {
  fs.writeFileSync(path.join(out,"quality.json"),JSON.stringify(report,null,2)+"\n")
}
module.exports={compare,observer,writeReport}

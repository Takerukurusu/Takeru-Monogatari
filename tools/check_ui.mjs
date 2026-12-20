import ts from '../sites-v23/node_modules/typescript/lib/typescript.js'
import {readFileSync,readdirSync} from 'node:fs'
const dir=new URL('../sites-v23/app/',import.meta.url)
let pairs=0,dynamic=0,files=0
const dynamicSites=[]
for(const file of readdirSync(dir,{recursive:true})){
 if(!/\.tsx?$/.test(file)||/server-profile|owner\.ts/.test(file))continue
 const src=ts.createSourceFile(file,readFileSync(new URL(file,dir),'utf8'),ts.ScriptTarget.Latest,true)
 if(src.parseDiagnostics.length)throw Error('parse error '+file)
 files++
 function visit(n){
  if(ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==='l'){
   if(n.arguments.length!==2||n.arguments.some(a=>ts.isStringLiteralLike(a)&&!a.text.trim()))throw Error(file+' line '+(src.getLineAndCharacterOfPosition(n.getStart()).line+1))
   if(n.arguments.every(ts.isStringLiteralLike))pairs++
   else {dynamic++;dynamicSites.push({file,line:src.getLineAndCharacterOfPosition(n.getStart()).line+1,arguments:n.arguments.map(a=>ts.SyntaxKind[a.kind])})}
  }
  ts.forEachChild(n,visit)
 }
 visit(src)
}
if(!pairs)throw Error('no language pairs')
console.log({files,pairs,dynamic})

// Verify indexed bilingual dictionaries used by dynamic calls without loading profile data.
const lang=readFileSync(new URL("language.ts",dir),"utf8")
function words(name){const re=new RegExp("\\b"+name+'="([^"]+)"\\.split\\(" "\\)');const m=lang.match(re);if(!m)throw Error("missing dictionary "+name);return m[1].split(" ")}
for(const [a,b,count] of [["stats","statsJ",9],["cnPrefs","prefs",47]]){const x=words(a),y=words(b);if(x.length!==count||y.length!==count||[...x,...y].some(s=>!s.trim()))throw Error("dictionary mismatch "+a)}
if(process.argv.includes("--dynamic"))console.log(JSON.stringify(dynamicSites,null,2))

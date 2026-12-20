// Run at repository root. Report categories only, never private values.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
const files=execFileSync('git',['ls-files','-z','--','sites-v23/public'],{encoding:'utf8'}).split('\0')
const page=readFileSync('sites-v23/app/page.tsx','utf8')
const issues=[]
if(files.some(p=>p.endsWith('/v161s.jpg'))) issues.push('known private photo under public/')
if(/^["']use client["']/m.test(page)&&/import\s*\{[^}]*\bseed\b[^}]*\}\s*from\s*["'].\/data["']/.test(page)){
 issues.push('client imports built-in seed')
}
for(const issue of issues) console.error('REVIEW:',issue)
if(issues.length) process.exitCode=2
else console.log('No known markers. Manual source and built-asset review still required.')

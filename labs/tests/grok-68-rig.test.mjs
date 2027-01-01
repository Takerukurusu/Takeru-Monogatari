import {spawnSync} from "node:child_process"
import {dirname,join} from "node:path"
import {fileURLToPath} from "node:url"
import test from "node:test"
import assert from "node:assert/strict"

const root=join(dirname(fileURLToPath(import.meta.url)),"..","..")

test("grok 6.8 rig prototype gate",()=>{
  const r=spawnSync(process.execPath,["--test",join(root,"tools/test_grok_68_rig.mjs")],{cwd:root,encoding:"utf8"})
  assert.equal(r.status,0,r.stdout+"\n"+r.stderr)
})

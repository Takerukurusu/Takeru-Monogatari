import assert from 'node:assert/strict'
import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { deriveContract, verifyContract } from './wiring-tree-contract.mjs'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'qa-tree-fiction-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const env = { PATH: process.env.PATH, HOME: dir, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_SYSTEM: '/dev/null', LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0' }
  const git = (...args) => execFileSync('git', args, { cwd: dir, env, encoding: 'utf8', stdio: ['ignore','pipe','pipe'] }).trimEnd()
  git('init', '-q')
  const put = (p, text) => {
    const path = join(dir, p)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
  }
  put('a.c','fictional file\n')
  put('a/日本語.txt','fictional raw\n')
  put('a/nested/two.txt','fictional raw two\n')
  put('other.txt','must remain\n')
  function inventory() {
    git('add','-A')
    const root = git('write-tree')
    const tree = git('ls-tree','-r','-t','-z',root).split('\0').filter(Boolean).map(line => {
      const m = /^(\d+) (\w+) ([0-9a-f]{40})\t([\s\S]+)$/.exec(line)
      assert.ok(m)
      return { mode:m[1], type:m[2], sha:m[3], path:m[4] }
    })
    return { root, tree, truncated:false }
  }
  const base = inventory()
  const targets = ['a/日本語.txt','a/nested/two.txt']
  const applyOne = i => put(targets[i], 'fictional applied ' + i + '\n')
  applyOne(0); applyOne(1)
  const applied = inventory()
  const manifest = targets.map(path => ({ path,
    before:base.tree.find(e=>e.path===path).sha,
    after:applied.tree.find(e=>e.path===path).sha }))
  return { base, applied, manifest, dir, put, inventory, applyOne }
}

test('metadata prediction exactly matches Git write-tree for nested and UTF-8 paths', t => {
  const f = fixture(t)
  const result = deriveContract(f.base, f.manifest)
  assert.equal(result.exactAfterRoot, f.applied.root)
  assert.equal(result.targetCount,2)
  assert.equal(verifyContract(f.base,f.manifest,f.applied).matches,true)
})
test('before and partially applied root do not match the exact after root', t => {
  const f = fixture(t)
  assert.equal(verifyContract(f.base,f.manifest,f.base).matches,false)
  f.put('a/nested/two.txt','fictional raw two\n')
  assert.equal(verifyContract(f.base,f.manifest,f.inventory()).matches,false)
})
test('all targets applied but extra addition, edit, deletion or mode change is rejected', t => {
  const f = fixture(t)
  f.put('extra.txt','fictional extra')
  assert.equal(verifyContract(f.base,f.manifest,f.inventory()).matches,false)
  rmSync(join(f.dir,'extra.txt'))
  f.put('other.txt','unexpected edit')
  assert.equal(verifyContract(f.base,f.manifest,f.inventory()).matches,false)
  f.put('other.txt','must remain\n')
  rmSync(join(f.dir,'other.txt'))
  assert.equal(verifyContract(f.base,f.manifest,f.inventory()).matches,false)
  f.put('other.txt','must remain\n')
  chmodSync(join(f.dir,'other.txt'),0o755)
  assert.equal(verifyContract(f.base,f.manifest,f.inventory()).matches,false)
})
test('invalid, truncated, duplicate or missing directory metadata cannot attest', t => {
  const f = fixture(t)
  for(const bad of [
    {...f.base,truncated:true},
    {...f.base,root:'0'.repeat(40)},
    {...f.base,tree:[...f.base.tree,f.base.tree[0]]},
    {...f.base,tree:f.base.tree.filter(e=>e.path!=='a/nested')},
    {...f.base,tree:f.base.tree.map(e=>e.path==='a'?{...e,sha:'0'.repeat(40)}:e)},
  ]) assert.throws(()=>deriveContract(bad,f.manifest))
})
test('wrong before hash, no-op, duplicate target and directory target cannot attest', t => {
  const f = fixture(t)
  const first = f.manifest[0]
  for(const bad of [
    [{...first,before:'0'.repeat(40)}],
    [{...first,after:first.before}],
    [first,first],
    [{path:'a',before:f.base.tree.find(e=>e.path==='a').sha,after:first.after}],
    [{...first,path:'../fixture'}],
  ]) assert.throws(()=>deriveContract(f.base,bad))
})
test('tampered claimed candidate root or entry rejected even if root string matches', t => {
  const f = fixture(t)
  assert.throws(()=>verifyContract(f.base,f.manifest,{...f.base,root:f.applied.root}))
  const changed = {...f.applied,tree:f.applied.tree.map(e=>e.path==='other.txt'?{...e,sha:'0'.repeat(40)}:e)}
  assert.throws(()=>verifyContract(f.base,f.manifest,changed))
})

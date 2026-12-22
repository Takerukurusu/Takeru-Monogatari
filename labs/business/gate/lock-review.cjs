// Compare two detached npm v3 lockfile snapshots. Use only the trusted npm bundled with Node.
// No project code, lifecycle scripts, network, install, audit or output of dependency names.
'use strict'
const { createRequire } = require('node:module')
const { join, resolve } = require('node:path')
const { readFileSync } = require('node:fs')
const fields = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']
const read = file => JSON.parse(readFileSync(file, 'utf8'))
function changes(a = {}, b = {}) {
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k])
}
function inputs(path) {
  const manifest = read(join(path, 'package.json'))
  const lock = read(join(path, 'package-lock.json'))
  const rows = lock.packages
  if (lock.lockfileVersion !== 3 || !rows?.[''] || manifest.workspaces ||
      Object.entries(rows).some(([k,v]) => v.link || (k && (!k.startsWith('node_modules/') ||
        k.includes('..') || k.includes('\\') || !v.version)))) throw Error('unsupported')
  const rootDrift = fields.reduce((n,k) => n + changes(manifest[k], rows[''][k]).length, 0)
  return {manifest, rows, rootDrift}
}
async function inspect(npm, path) {
  const req = createRequire(join(npm, 'package.json'))
  const Arborist = req('@npmcli/arborist')
  const compatible = (rules, target) => {
    if (!rules) return true
    const list = [].concat(rules)
    return !list.includes('!' + target) &&
      (list.includes(target) || list.includes('any') || list.every(x => x.startsWith('!')))
  }
  const semver = req('semver')
  const {manifest, rows, rootDrift} = inputs(path)
  const tree = await new Arborist({path, offline:true, ignoreScripts:true, audit:false}).loadVirtual()
  const versions = Object.create(null)
  const groups = new Map()
  let invalid = 0, peerInvalid = 0, engineMismatch = 0, installFlags = 0, noIntegrity = 0
  let skippedEngine = 0, bundledWithoutIntegrity = 0
  for (const n of tree.inventory.values()) {
    const range = n.package.engines?.node
    if (range && !semver.satisfies(process.version, range)) {
      const row = rows[n.location]
      if (row?.optional && (!compatible(row.os, process.platform) || !compatible(row.cpu, process.arch)))
        skippedEngine++
      else engineMismatch++
    }
    for (const e of n.edgesOut.values()) {
      if (!e.valid && !(e.optional && !e.to)) {
        invalid++
        if (e.peer) peerInvalid++
      }
    }
    if (n.isRoot) continue
    if (rows[n.location]?.version !== n.version) throw Error('inventory')
    versions[n.location] = n.version
    if (!groups.has(n.name)) groups.set(n.name, new Set())
    groups.get(n.name).add(n.version)
    if (rows[n.location].hasInstallScript) installFlags++
    if (!rows[n.location].integrity) {
      if (rows[n.location].inBundle && !rows[n.location].resolved) bundledWithoutIntegrity++
      else noIntegrity++
    }
  }
  const paths = Object.keys(versions).length
  if (paths !== Object.keys(rows).length - 1) throw Error('coverage')
  const multiVersion = [...groups.values()].filter(s => s.size > 1).length
  return {manifest,versions,stats:{paths,rootDrift,invalid,peerInvalid,engineMismatch,
    skippedEngine,installFlags,noIntegrity,bundledWithoutIntegrity,multiVersion}}
}
function compare(a,b,planned=[]) {
  const changesByKind = fields.map(k => changes(a.manifest[k], b.manifest[k]))
  const all = new Set(planned)
  const overlap = changesByKind.map(list => list.filter(k => all.has(k)).length)
  const selected = fields.map(k => Object.keys(a.manifest[k] || {}).filter(n => all.has(n)).length)
  const delta = changes(a.versions,b.versions)
  const added = delta.filter(k => !Object.hasOwn(a.versions,k)).length
  const removed = delta.filter(k => !Object.hasOwn(b.versions,k)).length
  return {before:a.stats,after:b.stats,fields,direct:changesByKind.map(x=>x.length),
    selected,overlap,added,removed,changed:delta.length-added-removed}
}
module.exports = {inputs, inspect, compare}
if (require.main === module) {
  const [npm, before, after, ...planned] = process.argv.slice(2)
  async function main() {
    if (!npm || !before || !after) throw Error('arguments')
    const a = await inspect(resolve(npm), resolve(before))
    const b = await inspect(resolve(npm), resolve(after))
    console.log(JSON.stringify(compare(a,b,planned)))
    if ([a,b].some(({stats:s})=>s.rootDrift || s.invalid || s.engineMismatch || s.noIntegrity))
      process.exitCode = 1
  }
  main().catch(() => { console.error('Check npm path, file permissions and detached v3 inputs.'); process.exitCode = 2 })
}

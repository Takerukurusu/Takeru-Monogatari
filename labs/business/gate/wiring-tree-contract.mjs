// Metadata-only Git tree contract for a manifest-based wiring application.
// Input: {root: <commit.tree.sha>, truncated: false, tree: <recursive entries>}
// Manifest: [{path,before,after}] with no replacement text or source bytes.
// All SHA-1 tree objects are independently reconstructed; never print paths.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const hex = x => typeof x === 'string' && /^[0-9a-f]{40}$/.test(x)
const modeType = {
  '040000': 'tree', '100644': 'blob', '100755': 'blob',
  '120000': 'blob', '160000': 'commit',
}
const gitTree = chunks => {
  const bytes = Buffer.concat(chunks)
  return createHash('sha1').update('tree ' + bytes.length + '\0').update(bytes).digest('hex')
}
const safePath = p => typeof p === 'string' && p.length > 0 &&
  !p.includes('\0') && !p.includes('\\') &&
  p.split('/').every(s => s && s !== '.' && s !== '..') &&
  Buffer.from(p, 'utf8').toString('utf8') === p
function treeModel(input) {
  if (!input || input.truncated !== false || !hex(input.root) || !Array.isArray(input.tree))
    throw Error('Invalid or incomplete tree inventory')
  const entries = new Map()
  for (const e of input.tree) {
    if (!e || !safePath(e.path) || entries.has(e.path) || !hex(e.sha) || modeType[e.mode] !== e.type)
      throw Error('Invalid or duplicate tree entry')
    entries.set(e.path, { path: e.path, mode: e.mode, type: e.type, sha: e.sha })
  }
  const dirs = new Map([['', []]])
  for (const [p, e] of entries) if (e.type === 'tree') dirs.set(p, [])
  for (const [p, e] of entries) {
    const slash = p.lastIndexOf('/')
    const parent = slash < 0 ? '' : p.slice(0, slash)
    if (!dirs.has(parent)) throw Error('Missing directory or non-tree parent')
    dirs.get(parent).push({ ...e, name: p.slice(slash + 1) })
  }
  // Git sorts tree names bytewise with a virtual slash for subtrees.
  for (const children of dirs.values())
    children.sort((a, b) => Buffer.compare(Buffer.from(a.name + (a.type === 'tree' ? '/' : '')),
                                        Buffer.from(b.name + (b.type === 'tree' ? '/' : ''))))
  const ordered = [...dirs.keys()].sort((a, b) => b.split('/').length - a.split('/').length || b.length - a.length)
  function rebuild(replacements, verifyOriginal = false) {
    const ids = new Map()
    for (const p of ordered) {
      const chunks = dirs.get(p).map(e => {
        const sha = e.type === 'tree' ? ids.get(e.path) : (replacements.get(e.path) ?? e.sha)
        if (!hex(sha)) throw Error('Invalid child hash')
        return Buffer.concat([Buffer.from((e.type === 'tree' ? '40000' : e.mode) + ' ' + e.name + '\0'),
                              Buffer.from(sha, 'hex')])
      })
      const sha = gitTree(chunks)
      if (verifyOriginal && sha !== (p === '' ? input.root : entries.get(p).sha))
        throw Error('Tree hash does not match inventory')
      ids.set(p, sha)
    }
    return ids.get('')
  }
  rebuild(new Map(), true)
  return { entries, rebuild }
}
export function deriveContract(base, manifest) {
  const model = treeModel(base)
  if (!Array.isArray(manifest) || manifest.length === 0)
    throw Error('Empty or invalid manifest')
  const replacements = new Map()
  for (const item of manifest) {
    if (!item || !safePath(item.path) || replacements.has(item.path) ||
        !hex(item.before) || !hex(item.after) || item.before === item.after)
      throw Error('Invalid or duplicate target')
    const actual = model.entries.get(item.path)
    if (!actual || actual.type !== 'blob' || !['100644', '100755'].includes(actual.mode) || actual.sha !== item.before)
      throw Error('Target is not a regular before-state blob')
    replacements.set(item.path, item.after)
  }
  return { beforeRoot: base.root, exactAfterRoot: model.rebuild(replacements),
    targetCount: replacements.size, entryCount: model.entries.size }
}
export function verifyContract(base, manifest, candidate) {
  const result = deriveContract(base, manifest)
  treeModel(candidate)
  return { ...result, candidateRoot: candidate.root, matches: candidate.root === result.exactAfterRoot }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [base, manifest, candidate, ...extra] = process.argv.slice(2)
    if (!base || !manifest || extra.length) throw Error('Usage: base.json manifest-projection.json [candidate.json]')
    const read = path => JSON.parse(readFileSync(path, 'utf8'))
    const result = candidate ? verifyContract(read(base), read(manifest), read(candidate)) : deriveContract(read(base), read(manifest))
    console.log(JSON.stringify(result))
    if (result.matches === false) process.exitCode = 1
  } catch {
    console.error('Invalid tree or manifest; no exact-application attestation.')
    process.exitCode = 2
  }
}

// AS-01 ship-surface regression guard (offline, fictional data only).
// Locks in isolation properties already achieved on main so a later change
// cannot silently reintroduce them:
//  - private vehicle photo / base64 payloads stay out of public/
//  - server-only baseline/media sources stay unconfigured placeholders
//  - client components never import server-only modules
//  - storage routes resolve the owner baseline before touching storage
//  - the public fixture stays neutral and bootstrap has no fixture fallback
// This is a static guard, not a private-build scan: assets that ship in
// public/ by design (including owner-gated rendering) are out of scope here.
import test from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const app = join(root, "sites-v23", "app")
const read = (...parts) => readFileSync(join(...parts), "utf8")

// Static directories are served recursively, including new home/ and companion/
// subtrees. Check every basename before descending; never follow symlinks.
function assertSafePublicTree(dir, prefix = "public/") {
  let files = 0
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const name = entry.name
    const path = prefix + name
    assert.ok(!entry.isSymbolicLink(), `symlink in public/: ${path}`)
    assert.ok(!/^v161s\.jpg$/i.test(name), `vehicle photo must stay owner-gated: ${path}`)
    assert.ok(!/\.b64\.txt$/i.test(name), `base64 payload in public/: ${path}`)
    assert.ok(!/^\.env/i.test(name), `env file in public/: ${path}`)
    assert.ok(!/\.(pem|key|p12|pfx|db|sqlite3?|zip|tar|gz|tgbackup|mou2)$/i.test(name), `restricted file in public/: ${path}`)
    if (entry.isDirectory()) files += assertSafePublicTree(join(dir, name), path + "/")
    else {
      assert.ok(entry.isFile(), `not a regular public file: ${path}`)
      files++
    }
  }
  return files
}

test("public/ carries no private photo, base64 payload, or credential file at any depth", () => {
  assert.ok(assertSafePublicTree(join(root, "sites-v23", "public")) > 0, "public tree scan must not be vacuous")
})

test("public tree guard rejects nested restricted files and symlinks", () => {
  const dir = mkdtempSync(join(tmpdir(), "mou-public-guard-"))
  try {
    const nested = join(dir, "home", "nested")
    mkdirSync(nested, { recursive: true })
    writeFileSync(join(nested, "fictional-art.webp"), "test")
    assert.equal(assertSafePublicTree(dir), 1)
    for (const name of ["V161S.JPG", "x.B64.TXT", ".env.example", "mock.pem", "mock.sqlite3", "mock.tgbackup", "mock.zip"]) {
      const file = join(nested, name)
      writeFileSync(file, "fictional test")
      assert.throws(() => assertSafePublicTree(dir), /vehicle photo|base64 payload|env file|restricted file/, name)
      rmSync(file)
    }
    symlinkSync(join(nested, "fictional-art.webp"), join(nested, "alias.webp"))
    assert.throws(() => assertSafePublicTree(dir), /symlink in public/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("baseline and media sources stay unconfigured placeholders", () => {
  const baseline = read(app, "baseline", "source.ts")
  assert.match(baseline, /configuredBaseline\(\)[^{]*\{return null\}/)
  assert.ok(!/ownerId\s*:\s*["']/.test(baseline), "no owner ID literal in public source")
  const media = read(app, "media", "source.ts")
  assert.match(media, /configuredVehiclePhoto\(\)[^{]*\{return null\}/)
  assert.ok(!/Uint8Array\.from|atob\(|Buffer\.from/.test(media), "no embedded photo bytes in public source")
  assert.ok(!/[A-Za-z0-9+/=]{200,}/.test(media), "no long encoded payload in media source")
})

test("client components and top-level app modules never import server-only code", () => {
  const forbidden = ["./store", "./chatgpt-auth", "../db", "cloudflare:workers", "./baseline/source", "./media/source"]
  const files = readdirSync(app).filter((name) => /\.(ts|tsx)$/.test(name))
  assert.ok(files.length > 50, "app module scan must not be vacuous")
  for (const name of files) {
    const body = read(app, name)
    const isClient = body.includes('"use client"') || body.includes("'use client'")
    for (const spec of forbidden) {
      const imports = new RegExp(`from\\s+["']${spec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`)
      if (spec === "./baseline/source" || spec === "./media/source") {
        assert.ok(!imports.test(body), `${name} must not import ${spec}; only server routes may`)
      } else if (isClient) {
        assert.ok(!imports.test(body), `client component ${name} must not import ${spec}`)
      }
    }
  }
})

// Delimit each exported HTTP handler: an import or a preceding handler is
// not evidence of a gate. This is a source-order guard; runtime tests
// remain responsible for actual authorization and side-effect behavior.
function handlerBody(source, method) {
  const exports = [...source.matchAll(/^export\s+async\s+function\s+(GET|POST)\s*\(/gm)]
  const at = exports.findIndex((match) => match[1] === method)
  assert.ok(at !== -1, "missing " + method + " handler")
  return source.slice(exports[at].index, exports[at + 1]?.index ?? source.length)
}

function assertOwnerGate(body, label) {
  const code = body.replace(/^\s*\/\/.*$/gm, "")
  const gate = /\bawait\s+resolveBaseline\s*\(/.exec(code)
  const rejection = /\bif\s*\(\s*!access\.ok\s*\)\s*return\b/.exec(code)
  const storage = /\bawait\s+(?:read|write|recover|checkpoint|daily)\s*\(/.exec(code)
  assert.ok(gate && rejection && storage &&
    gate.index < rejection.index && rejection.index < storage.index,
    label + " must resolve and deny before storage")
}

test("storage routes resolve the owner baseline before storage access", () => {
  const api = read(app, "api", "route.ts")
  const mcp = read(app, "mcp", "route.ts")
  assertOwnerGate(handlerBody(api, "GET"), "api GET")
  assertOwnerGate(handlerBody(api, "POST"), "api POST")
  assertOwnerGate(handlerBody(mcp, "POST"), "mcp POST")
  const media = read(app, "media", "route.ts")
  assert.match(media, /if\(!who\|\|!privateMode\)return new Response\(null,\{status:403/,
    "vehicle asset must require owner + private mode")
  const baselineRoute = read(app, "baseline", "route.ts")
  assert.ok(!baselineRoute.includes(",true)"),
    "baseline route must not allow the public fixture")
})


test("storage guard rejects a missing or late gate in every handler", () => {
  const api = read(app, "api", "route.ts")
  const mcp = read(app, "mcp", "route.ts")
  for (const [source, method, label] of [[api, "GET", "api GET"], [api, "POST", "api POST"], [mcp, "POST", "mcp POST"]]) {
    const body = handlerBody(source, method)
    const removed = body.replace(/\bawait\s+resolveBaseline\s*\(/, "removedGate(")
    assert.notEqual(removed, body, label + " mutation must change source")
    const mutatedSource = source.replace(body, removed)
    assert.throws(() => assertOwnerGate(handlerBody(mutatedSource, method), label), /must resolve and deny before storage/)
    const commented = body.replace(/^(\s*)(const access=await resolveBaseline.*)$/m, "$1// $2")
    assert.notEqual(commented, body)
    assert.throws(() => assertOwnerGate(commented, label), /must resolve and deny before storage/)
    const earlyStorage = body.replace(/\bconst access=await resolveBaseline/, "await read(owner)\n const access=await resolveBaseline")
    assert.notEqual(earlyStorage, body)
    assert.throws(() => assertOwnerGate(earlyStorage, label), /must resolve and deny before storage/)
    const noRejection = body.replace(/\bif\(!access\.ok\)return\b/, "if(false)return")
    assert.notEqual(noRejection, body)
    assert.throws(() => assertOwnerGate(noRejection, label), /must resolve and deny before storage/)
  }
})

test("public fixture stays neutral and bootstrap has no fixture fallback", () => {
  const data = read(app, "data.ts")
  assert.match(data, /PUBLIC_FIXTURE_XP/)
  assert.match(data, /示例任务/)
  assert.match(data, /虚构示例/)
  const bootstrap = read(app, "bootstrap.ts")
  assert.ok(!bootstrap.includes("fixtureBaseline"), "bootstrap must not fall back to the fixture")
  assert.ok(existsSync(join(app, "baseline-contract.ts")), "shared baseline contract present")
})

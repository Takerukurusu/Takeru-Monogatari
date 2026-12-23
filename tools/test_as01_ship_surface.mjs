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
import { readdirSync, readFileSync, existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const app = join(root, "sites-v23", "app")
const read = (...parts) => readFileSync(join(...parts), "utf8")

test("public/ carries no private photo, base64 payload, or credential file", () => {
  const names = readdirSync(join(root, "sites-v23", "public"))
  assert.ok(!names.includes("v161s.jpg"), "vehicle photo must stay owner-gated, not static")
  for (const name of names) {
    assert.ok(!name.endsWith(".b64.txt"), `base64 payload in public/: ${name}`)
    assert.ok(!/^\.env/.test(name), `env file in public/: ${name}`)
    assert.ok(!/\.(pem|key|p12|pfx|db|sqlite3?|zip|tar|gz)$/i.test(name), `restricted file in public/: ${name}`)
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

test("storage routes resolve the owner baseline before storage access", () => {
  const api = read(app, "api", "route.ts")
  assert.ok(api.indexOf("resolveBaseline") > -1 && api.indexOf("resolveBaseline") < api.indexOf("await read("),
    "api GET must gate before read")
  assert.ok(api.lastIndexOf("resolveBaseline") < api.indexOf("await recover("),
    "api POST must gate before recover/write")
  const mcp = read(app, "mcp", "route.ts")
  assert.ok(mcp.indexOf("resolveBaseline") > -1 && mcp.indexOf("resolveBaseline") < mcp.indexOf("await read("),
    "mcp must gate before read/write")
  const media = read(app, "media", "route.ts")
  assert.match(media, /if\(!who\|\|!privateMode\)return new Response\(null,\{status:403/,
    "vehicle asset must require owner + private mode")
  const baselineRoute = read(app, "baseline", "route.ts")
  assert.ok(!baselineRoute.includes(",true)"),
    "baseline route must not allow the public fixture")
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

// Service worker offline behavior (#14): fictional origin and fixtures only.
// Loads sites-v23/public/mou-sw.js in a vm with fake CacheStorage/fetch so
// the offline reader fallback and the never-cache-private rules are covered
// behaviorally, not only by the static precache list in tools/check.py.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ORIGIN = "https://example.invalid";
const swSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "sites-v23", "public", "mou-sw.js"),
  "utf8",
);

function fakeResponse(path, { type = "image/webp", cacheControl = "", ok = true, redirected = false, url } = {}) {
  const headers = new Map([["content-type", type], ["cache-control", cacheControl]]);
  return {
    ok,
    redirected,
    url: url ?? new URL(path, ORIGIN).href,
    headers: { get: (name) => headers.get(name.toLowerCase()) ?? null },
    clone() { return fakeResponse(path, { type, cacheControl, ok, redirected, url: this.url }); },
  };
}

function loadSw({ fetchImpl, cachesSeed = {} } = {}) {
  const listeners = {};
  const stores = new Map(Object.entries(cachesSeed).map(([name, entries]) => [name, new Map(Object.entries(entries))]));
  const calls = { fetch: [], deleted: [], skipWaiting: 0, claim: 0 };
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        async match(path) { return store.get(path); },
        async put(path, response) { store.set(path, response); },
      };
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { calls.deleted.push(name); return stores.delete(name); },
  };
  const self = {
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: async () => { calls.skipWaiting += 1; },
    clients: { claim: async () => { calls.claim += 1; }, matchAll: async () => [], openWindow: async () => {} },
  };
  const sandbox = {
    self,
    caches,
    location: { origin: ORIGIN },
    URL,
    Response,
    fetch: async (input, init) => {
      const path = typeof input === "string" ? input : new URL(input.url).pathname;
      calls.fetch.push({ path, init });
      return fetchImpl(path, input, init);
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(swSource, sandbox);
  return { listeners, stores, calls };
}

function lifecycleEvent() {
  let waited;
  return { waitUntil(p) { waited = p; }, done: () => waited };
}

function fetchEvent({ path = "/", method = "GET", mode = "navigate", origin = ORIGIN } = {}) {
  let responded;
  return {
    request: { url: origin + path, method, mode },
    respondWith(p) { responded = p; },
    get responded() { return responded; },
  };
}

test("install precaches only the offline reader and skips waiting", async () => {
  const { listeners, stores, calls } = loadSw({
    fetchImpl: (path) => fakeResponse(path, { type: path.endsWith(".html") ? "text/html" : "text/javascript" }),
  });
  const event = lifecycleEvent();
  listeners.install(event);
  await event.done();
  assert.equal(calls.skipWaiting, 1);
  assert.deepEqual(calls.fetch.map((c) => c.path).sort(), ["/reader.html", "/reader.js"]);
  const [cache] = stores.values();
  assert.deepEqual([...cache.keys()].sort(), ["/reader.html", "/reader.js"]);
});

test("install still completes when the reader cannot be fetched yet", async () => {
  const { listeners, calls } = loadSw({ fetchImpl: () => { throw new Error("offline"); } });
  const event = lifecycleEvent();
  listeners.install(event);
  await event.done();
  assert.equal(calls.skipWaiting, 1);
});

test("activate deletes only stale mou-art caches and claims clients", async () => {
  const { listeners, stores, calls } = loadSw({
    fetchImpl: (path) => fakeResponse(path, { type: path.endsWith(".html") ? "text/html" : "text/javascript" }),
    cachesSeed: { "mou-art-old-v1-1": {}, "other-app": {} },
  });
  // Seed the current cache name by installing first.
  const install = lifecycleEvent();
  listeners.install(install);
  await install.done();
  const current = [...stores.keys()].find((k) => k.startsWith("mou-art-") && k !== "mou-art-old-v1-1");
  assert.ok(current, "install created the current cache");
  const event = lifecycleEvent();
  listeners.activate(event);
  await event.done();
  assert.deepEqual(calls.deleted, ["mou-art-old-v1-1"]);
  assert.ok(stores.has(current) && stores.has("other-app"));
  assert.equal(calls.claim, 1);
});

test("non-GET, cross-origin, query-string and API requests are never intercepted", () => {
  const { listeners } = loadSw({ fetchImpl: () => fakeResponse("/") });
  for (const spec of [
    { path: "/pet.webp", method: "POST", mode: "cors" },
    { path: "/pet.webp", mode: "cors", origin: "https://other.example" },
    { path: "/pet.webp?v=2", mode: "cors" },
    { path: "/api?backups=1", mode: "cors" },
    { path: "/media", mode: "cors" },
  ]) {
    const event = fetchEvent(spec);
    listeners.fetch(event);
    assert.equal(event.responded, undefined, JSON.stringify(spec));
  }
});

test("eligible cached asset is served without network; ineligible cache is bypassed", async () => {
  const good = fakeResponse("/pet.webp");
  let online = true;
  const seeded = loadSw({
    fetchImpl: (path) => {
      if (!online) throw new Error("must not fetch");
      return fakeResponse(path, { type: path.endsWith(".html") ? "text/html" : "text/javascript" });
    },
    cachesSeed: {},
  });
  const install = lifecycleEvent();
  seeded.listeners.install(install);
  await install.done().catch(() => {});
  const [cache] = seeded.stores.values();
  cache.set("/pet.webp", good);
  online = false;
  const hit = fetchEvent({ path: "/pet.webp", mode: "cors" });
  seeded.listeners.fetch(hit);
  assert.equal(await hit.responded, good);

  for (const bad of [
    fakeResponse("/pet.webp", { cacheControl: "private" }),
    fakeResponse("/pet.webp", { cacheControl: "no-store" }),
    fakeResponse("/pet.webp", { type: "text/html" }),
    fakeResponse("/pet.webp", { redirected: true }),
    fakeResponse("/pet.webp", { url: ORIGIN + "/other.webp" }),
  ]) {
    const fresh = fakeResponse("/pet.webp");
    const sw = loadSw({
      fetchImpl: (path) => path.startsWith("/reader")
        ? fakeResponse(path, { type: path.endsWith(".html") ? "text/html" : "text/javascript" })
        : fresh,
    });
    const ev = lifecycleEvent();
    sw.listeners.install(ev);
    await ev.done().catch(() => {});
    const [store] = sw.stores.values();
    store.set("/pet.webp", bad);
    const event = fetchEvent({ path: "/pet.webp", mode: "cors" });
    sw.listeners.fetch(event);
    assert.equal(await event.responded, fresh);
    assert.equal(store.get("/pet.webp").url, fresh.url, "eligible network copy replaces bad cache entry");
  }
});

test("navigation passes through online and falls back to the cached reader offline", async () => {
  const online = fakeResponse("/", { type: "text/html" });
  const sw = loadSw({ fetchImpl: () => online });
  const event = fetchEvent({ path: "/" });
  sw.listeners.fetch(event);
  assert.equal(await event.responded, online);

  const readerHtml = fakeResponse("/reader.html", { type: "text/html" });
  let readerOnline = true;
  const offline = loadSw({
    fetchImpl: (path) => {
      if (!readerOnline) throw new Error("offline");
      return fakeResponse(path, { type: path.endsWith(".html") ? "text/html" : "text/javascript" });
    },
  });
  const install = lifecycleEvent();
  offline.listeners.install(install);
  await install.done().catch(() => {});
  const [store] = offline.stores.values();
  store.set("/reader.html", readerHtml);
  store.set("/reader.js", fakeResponse("/reader.js", { type: "text/javascript" }));
  readerOnline = false;
  const nav = fetchEvent({ path: "/" });
  offline.listeners.fetch(nav);
  assert.equal(await nav.responded, readerHtml);
});

test("offline navigation without a cached reader returns a no-store 503", async () => {
  const sw = loadSw({ fetchImpl: () => { throw new Error("offline"); } });
  const nav = fetchEvent({ path: "/" });
  sw.listeners.fetch(nav);
  const response = await nav.responded;
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
});

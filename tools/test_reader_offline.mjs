// Offline reader behavior (#14): fictional snapshot and password only.
// Loads sites-v23/public/reader.js in a vm with a fake DOM/localStorage and
// real WebCrypto, so unlock, wrong-password, removal and backgrounding are
// covered behaviorally, not only by the static precache list in check.py.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const readerSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "sites-v23", "public", "reader.js"),
  "utf8",
);
const KEY = "mou-offline-1";
const PASSWORD = ["fictional", "password", "1"].join("-"); // fictional fixture only

// Encrypt a fictional snapshot exactly the way the vault writes it:
// PBKDF2-SHA256 600k + AES-GCM-256, salt/iv/data as plain number arrays.
async function makeSnapshot(payload, password = PASSWORD) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const base = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"],
  );
  const secret = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt"],
  );
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv }, secret, new TextEncoder().encode(JSON.stringify(payload)),
  );
  return JSON.stringify({ salt: [...salt], iv: [...iv], data: [...new Uint8Array(data)] });
}

const PAYLOAD = {
  when: "2099-01-01", lv: 3, exp: 42, km: 10, due: 20,
  rows: [["虚构任务甲", "进行中"], ["<b>不是 HTML</b>", ""]],
};

function loadReader(snapshot) {
  const store = new Map(snapshot == null ? [] : [[KEY, snapshot]]);
  const form = { hidden: false, onsubmit: null };
  const input = { value: "", oninput: null };
  const main = {
    textContent: "",
    children: [],
    append(el) { this.children.push(el); },
  };
  const listeners = { window: {}, document: {} };
  const document = {
    hidden: false,
    querySelector: (sel) => ({ form, main, input })[sel],
    createElement: () => ({ textContent: "" }),
    addEventListener: (type, fn) => { listeners.document[type] = fn; },
  };
  const sandbox = {
    document,
    window: { addEventListener: (type, fn) => { listeners.window[type] = fn; } },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    },
    crypto, TextEncoder, TextDecoder, JSON, Uint8Array,
  };
  vm.createContext(sandbox);
  vm.runInContext(readerSource, sandbox);
  const submit = async (password) => {
    input.value = password;
    await form.onsubmit({ preventDefault() {} });
  };
  return { form, input, main, store, listeners, document, submit };
}

test("no snapshot: form hidden with the enable-online hint", () => {
  const r = loadReader(null);
  assert.equal(r.form.hidden, true);
  assert.match(r.main.textContent, /本机没有离线快照/);
});

test("correct password decrypts and renders as text, then clears the password", async () => {
  const r = loadReader(await makeSnapshot(PAYLOAD));
  await r.submit(PASSWORD);
  assert.equal(r.main.textContent, "2099-01-01 · Lv.3 · 42 EXP");
  assert.deepEqual(
    r.main.children.map((c) => c.textContent),
    ["V161S\n10 / 20 km", "虚构任务甲\n进行中", "<b>不是 HTML</b>"],
  );
  assert.equal(r.form.hidden, true);
  assert.equal(r.input.value, "");
});

test("wrong password and malformed snapshot only say unlock failed", async () => {
  const wrong = loadReader(await makeSnapshot(PAYLOAD));
  await wrong.submit("fictional-password-2");
  assert.equal(wrong.main.textContent, "无法解锁 / 解除できません");
  assert.equal(wrong.main.children.length, 0);
  assert.equal(wrong.input.value, "");

  const broken = loadReader("{not json");
  await broken.submit(PASSWORD);
  assert.equal(broken.main.textContent, "无法解锁 / 解除できません");
  assert.equal(broken.input.value, "");
});

test("cross-tab removal clears the screen; recreation restores the form", async () => {
  const r = loadReader(await makeSnapshot(PAYLOAD));
  await r.submit(PASSWORD);
  assert.equal(r.form.hidden, true);
  r.store.delete(KEY);
  r.listeners.window.storage({ key: KEY, newValue: null });
  assert.match(r.main.textContent, /本机没有离线快照/);
  assert.equal(r.form.hidden, true);
  assert.equal(r.input.value, "");
  r.listeners.window.storage({ key: KEY, newValue: "x" });
  assert.equal(r.main.textContent, "");
  assert.equal(r.form.hidden, false);
  // Unrelated keys never disturb the reader.
  r.listeners.window.storage({ key: "other", newValue: null });
  assert.equal(r.form.hidden, false);
});

test("backgrounding clears decrypted content and the password", async () => {
  const r = loadReader(await makeSnapshot(PAYLOAD));
  await r.submit(PASSWORD);
  assert.match(r.main.textContent, /Lv\.3/);
  r.document.hidden = true;
  r.listeners.document.visibilitychange();
  assert.equal(r.main.textContent, "");
  assert.equal(r.input.value, "");
  assert.equal(r.form.hidden, false);
});

test("typing during unlock invalidates the pending unlock", async () => {
  const r = loadReader(await makeSnapshot(PAYLOAD));
  r.input.value = PASSWORD;
  const pending = r.form.onsubmit({ preventDefault() {} });
  r.input.oninput();
  await pending;
  assert.doesNotMatch(r.main.textContent, /Lv\.3/);
  assert.equal(r.main.children.length, 0);
});

test("snapshot replaced during unlock is not rendered", async () => {
  const r = loadReader(await makeSnapshot(PAYLOAD));
  // Pre-make the replacement: awaiting it after submit races the unlock's
  // own PBKDF2 derive, which can finish and render first under load.
  const replacement = await makeSnapshot({ ...PAYLOAD, lv: 9 });
  r.input.value = PASSWORD;
  const pending = r.form.onsubmit({ preventDefault() {} });
  r.store.set(KEY, replacement);
  await pending;
  assert.doesNotMatch(r.main.textContent, /Lv\./);
  assert.equal(r.main.children.length, 0);
  assert.equal(r.form.hidden, false);
});

test("reader page labels the password field and announces results (a11y)", () => {
  const html = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "..", "sites-v23", "public", "reader.html"),
    "utf8",
  );
  const input = html.match(/<input[^>]*type="password"[^>]*>/)?.[0] ?? "";
  // Placeholder alone is not an accessible name; screen readers need a label.
  assert.match(input, /aria-label="[^"]*本机口令[^"]*合言葉[^"]*"/);
  // Unlock success/failure text lands in <main>; announce it politely.
  assert.match(html, /<main[^>]*aria-live="polite"[^>]*>/);
  // reader.html is precached cache-first under the SW cache name; a same-name
  // edit never reaches installed clients, so the cache name must move off v67-1.
  const sw = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "..", "sites-v23", "public", "mou-sw.js"),
    "utf8",
  );
  const cache = sw.match(/mou-art-takeru-monogatari-v(\d+)-(\d+)/);
  assert.ok(cache, "SW cache name present");
  assert.ok(!(cache[1] === "67" && cache[2] === "1"), "SW cache name bumped for reader.html change");
});

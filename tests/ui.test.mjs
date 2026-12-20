import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createUI } from '../modules/ui/index.mjs';

// Lightweight DOM test double. It tests API and event logic, not browser rendering.
class Node extends EventTarget {
  constructor(tag, doc) { super(); this.tagName = tag; this.doc = doc; this.nodeType = 1; this.children = []; this.attrs = {}; this.isConnected = false; }
  append(...children) { this.children.push(...children); }
  setAttribute(key, value) { this.attrs[key] = value; }
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
  showModal() { this.open = true; }
  close(value) { this.open = false; this.returnValue = value; this.dispatchEvent(new Event('close')); }
  focus() { this.doc.activeElement = this; }
}
function setup() {
  const doc = { createElement: tag => new Node(tag, doc), activeElement: null };
  return { doc, ui: createUI(doc) };
}
test('button variants, callback, disabled, and validation', () => {
  const { ui } = setup(); let clicks = 0;
  const b = ui.button({ label: '模拟按钮', onClick: () => clicks++ });
  assert.equal(b.tagName, 'button'); assert.equal(b.type, 'button');
  assert.match(b.className, /--primary/); b.click(); assert.equal(clicks, 1);
  const off = ui.button({ label: '不可用', variant: 'secondary', disabled: true, onClick: () => clicks++ });
  off.click(); assert.equal(clicks, 1);
  assert.throws(() => ui.button({ label: 'x', variant: 'unknown' }), TypeError);
});
test('panel and card preserve text, never inject markup', () => {
  const { ui, doc } = setup();
  const p = ui.panel({ title: '模拟', content: '<script>mock</script>' });
  assert.equal(p.children[1].textContent, '<script>mock</script>');
  const child = doc.createElement('div');
  assert.equal(ui.panel({ title: '模拟', content: child }).children[1], child);
  const c = ui.card({ title: '虚构指标', value: '42', description: '模拟' });
  assert.equal(c.children[1].textContent, '42');
  assert.throws(() => ui.card({ title: 'x', value: 42 }), TypeError);
});
test('status uses text and validates semantic variants', () => {
  const { ui } = setup();
  const s = ui.status({ label: '等待确认', tone: 'warning' });
  assert.equal(s.textContent, '等待确认'); assert.match(s.className, /--warning/);
  assert.throws(() => ui.status({ label: 'x', tone: 'bad' }), TypeError);
});
test('navigation updates selection, aria state and only emits changed selections', () => {
  const { ui } = setup(), selected = [];
  const n = ui.navigation({ label: '模拟导航', items: [{ id: 'a', label: '甲' },{ id: 'b', label: '乙' }], onSelect: id => selected.push(id) });
  assert.equal(n.getSelected(), 'a'); assert.equal(n.element.attrs['aria-label'], '模拟导航');
  n.element.children[1].click(); n.element.children[1].click();
  assert.equal(n.getSelected(), 'b'); assert.deepEqual(selected, ['b']);
  assert.equal(n.element.children[0].attrs['aria-pressed'], 'false');
  assert.equal(n.element.children[1].attrs['aria-pressed'], 'true');
  n.setSelected('a'); assert.deepEqual(selected, ['b']);
  assert.throws(() => n.setSelected('c'), TypeError);
  assert.throws(() => ui.navigation({ label: 'x', items: [{id:'a',label:'a'},{id:'a',label:'b'}] }), TypeError);
});
test('dialog requires mounting, dispatches confirm/cancel, and restores focus', () => {
  const { ui, doc } = setup(); let confirmed = 0, cancelled = 0;
  const prior = doc.createElement('button'); prior.focus();
  const d = ui.dialog({ title: '模拟操作', message: '完全虚构', onConfirm: () => confirmed++, onCancel: () => cancelled++ });
  assert.throws(() => d.open(), /Mount/);
  d.element.isConnected = true; d.open();
  assert.equal(d.element.open, true);
  d.element.children[2].children[1].click();
  assert.equal(confirmed, 1); assert.equal(doc.activeElement, prior);
  d.open(); d.element.dispatchEvent(new Event('cancel', { cancelable: true }));
  assert.equal(cancelled, 1); assert.equal(d.element.open, false);
  d.open(); d.close(); d.close(); assert.equal(cancelled, 2);
});
test('CSS scoping, focus and responsive definitions', () => {
  const css = readFileSync(new URL('../modules/ui/components.css',import.meta.url),'utf8');
  assert.match(css,/\.tm6-scope \.tm6-button:focus-visible/);
  assert.match(css,/@media \(max-width: 420px\)/);
  assert.doesNotMatch(css,/@import|url\(/);
  assert.doesNotMatch(css,/\n\s*(body|html|:root)\s*[{,]/);
});

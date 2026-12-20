import { createRpg } from "./rpg.mjs";
// Framework-neutral DOM components. No fetch, storage, site or production deps.
const variants = new Set(['primary', 'secondary', 'danger']);
const tones = new Set(['neutral', 'success', 'warning', 'danger']);
function requiredText(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(name + ' must be nonempty text');
  return value;
}
function optionalHandler(fn, name) {
  if (fn !== undefined && typeof fn !== 'function') throw new TypeError(name + ' must be a function');
  return fn;
}
export function createUI(doc) {
  if (!doc || typeof doc.createElement !== 'function') throw new TypeError('A DOM document is required');
  const el = (tag, css, text) => {
    const node = doc.createElement(tag);
    node.className = css;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const heading = title => el('h2', 'tm6-heading', requiredText(title, 'title'));
  function button({ label, variant = 'primary', disabled = false, onClick } = {}) {
    if (!variants.has(variant)) throw new TypeError('Unknown button variant');
    const node = el('button', 'tm6-button tm6-button--' + variant, requiredText(label, 'label'));
    node.type = 'button';
    node.disabled = Boolean(disabled);
    if (optionalHandler(onClick, 'onClick')) node.addEventListener('click', onClick);
    return node;
  }
  function panel({ title, content } = {}) {
    const node = el('section', 'tm6-panel');
    node.append(heading(title));
    if (typeof content === 'string') node.append(el('p', 'tm6-copy', content));
    else if (content !== undefined) {
      if (!content || typeof content.nodeType !== 'number') throw new TypeError('content must be a DOM node or text');
      node.append(content);
    }
    return node;
  }
  function card({ title, value, description } = {}) {
    const node = el('article', 'tm6-card');
    node.append(heading(title), el('p', 'tm6-value', requiredText(value, 'value')));
    if (description !== undefined) node.append(el('p', 'tm6-copy', requiredText(description, 'description')));
    return node;
  }
  function status({ label, tone = 'neutral' } = {}) {
    if (!tones.has(tone)) throw new TypeError('Unknown status tone');
    return el('span', 'tm6-status tm6-status--' + tone, requiredText(label, 'label'));
  }
  function navigation({ label, items, selected, onSelect } = {}) {
    optionalHandler(onSelect, 'onSelect');
    if (!Array.isArray(items) || !items.length) throw new TypeError('items must be nonempty');
    const entries = items.map(x => ({ id: requiredText(x?.id,'item ID'), label: requiredText(x?.label,'item label') }));
    if (new Set(entries.map(x => x.id)).size !== entries.length) throw new TypeError('Duplicate navigation ID');
    if (selected !== undefined && !entries.some(x => x.id === selected)) throw new TypeError('Unknown selected ID');
    const node = el('nav', 'tm6-nav');
    node.setAttribute('aria-label', requiredText(label, 'label'));
    const controls = new Map();
    let active = selected ?? entries[0].id;
    function setSelected(id) {
      if (!controls.has(id)) throw new TypeError('Unknown navigation ID');
      active = id;
      for (const [key, control] of controls) control.setAttribute('aria-pressed', String(key === active));
    }
    for (const item of entries) {
      const control = el('button', 'tm6-nav-button', item.label);
      control.type = 'button';
      controls.set(item.id, control);
      control.addEventListener('click', () => {
        if (active === item.id) return;
        setSelected(item.id);
        onSelect?.(item.id);
      });
      node.append(control);
    }
    setSelected(active);
    return Object.freeze({ element: node, setSelected, getSelected: () => active });
  }
  function dialog({ title, message, confirmLabel = '确认', cancelLabel = '取消', onConfirm, onCancel } = {}) {
    optionalHandler(onConfirm, 'onConfirm'); optionalHandler(onCancel, 'onCancel');
    const node = el('dialog', 'tm6-dialog');
    node.setAttribute('aria-label', requiredText(title, 'title'));
    node.append(heading(title), el('p', 'tm6-copy', requiredText(message, 'message')));
    const actions = el('div', 'tm6-actions');
    let previousFocus;
    function open() {
      if (!node.isConnected) throw new Error('Mount dialog inside .tm6-scope before opening');
      if (node.open) return;
      previousFocus = doc.activeElement;
      node.returnValue = '';
      node.showModal();
    }
    function close() { if (node.open) node.close('cancel'); }
    const cancel = button({ label: cancelLabel, variant: 'secondary', onClick: close });
    cancel.setAttribute('autofocus', '');
    const confirm = button({ label: confirmLabel, onClick: () => { if (node.open) node.close('confirm'); } });
    actions.append(cancel, confirm);
    node.append(actions);
    node.addEventListener('cancel', event => { event.preventDefault(); close(); });
    node.addEventListener('close', () => {
      const result = node.returnValue;
      previousFocus?.focus?.();
      previousFocus = undefined;
      if (result === 'confirm') onConfirm?.();
      else onCancel?.();
    });
    return Object.freeze({ element: node, open, close });
  }
  const base = { button, panel, card, status, navigation, dialog };
  return Object.freeze({ ...base, ...createRpg(doc, base) });
}

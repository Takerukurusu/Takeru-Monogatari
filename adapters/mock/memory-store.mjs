// Local synthetic records only. No I/O or persistence.
const mockId = /^mock-[a-z0-9]+(?:-[a-z0-9]+)*$/;
function validateId(id) {
  if (typeof id !== 'string' || !mockId.test(id)) {
    throw new TypeError('Only mock- IDs are allowed');
  }
}
function validate(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record) ||
      Object.keys(record).length !== 2 ||
      !Object.hasOwn(record, 'id') || !Object.hasOwn(record, 'label')) {
    throw new TypeError('Invalid synthetic record shape');
  }
  validateId(record.id);
  if (typeof record.label !== 'string' || !record.label.trim()) {
    throw new TypeError('Mock label must be nonempty text');
  }
  return { id: record.id, label: record.label };
}
export function createMockStore(initial = []) {
  if (!Array.isArray(initial)) throw new TypeError('Mock fixtures must be an array');
  const seeds = initial.map(validate);
  if (new Set(seeds.map(x => x.id)).size !== seeds.length) {
    throw new TypeError('Duplicate mock fixture ID');
  }
  let records;
  const reset = () => { records = new Map(seeds.map(x => [x.id, { ...x }])); };
  reset();
  return Object.freeze({
    list() { return [...records.values()].map(x => ({ ...x })); },
    get(id) { validateId(id); const item = records.get(id); return item && { ...item }; },
    put(record) { const item = validate(record); records.set(item.id, item); },
    remove(id) { validateId(id); return records.delete(id); },
    reset
  });
}

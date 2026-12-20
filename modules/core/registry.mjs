// Standalone, local module metadata; not a production registration API.
const validId = /^M\d{2,}$/;
export function createRegistry() {
  const modules = new Map();
  return Object.freeze({
    register(descriptor) {
      const { id, name } = descriptor ?? {};
      if (typeof id !== 'string' || !validId.test(id) ||
          typeof name !== 'string' || !name.trim()) {
        throw new TypeError('Invalid local module descriptor');
      }
      if (modules.has(id)) throw new Error('Duplicate module ID: ' + id);
      modules.set(id, Object.freeze({ id, name }));
    },
    list() { return [...modules.values()]; },
    get(id) { return modules.get(id); }
  });
}

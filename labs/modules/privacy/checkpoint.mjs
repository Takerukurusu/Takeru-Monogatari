// The adapter supplies isolated write, read, compare and publish operations.
// Failure before publish must leave the previous index entry untouched.
export async function publishVerified(snapshot, adapter) {
  const expected = structuredClone(snapshot);
  const key = await adapter.write(structuredClone(expected));
  if (typeof key !== 'string' || !key) throw new Error('Missing checkpoint key');
  const actual = await adapter.read(key);
  if (actual == null || (await adapter.matches(expected, actual)) !== true)
    throw new Error('Checkpoint verification failed');
  return adapter.publish(key);
}

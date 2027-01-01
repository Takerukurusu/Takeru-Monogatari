// Public adapter contract. A private 6.8 adapter implements this outside the
// public repo. This file names no private assets.

export const ADAPTER_CONTRACT_VERSION = 1;

export function assertAdapterContract(adapter) {
  if (!adapter || typeof adapter !== "object") throw new Error("adapter missing");
  if (adapter.contractVersion !== ADAPTER_CONTRACT_VERSION) {
    throw new Error(`adapter contractVersion must be ${ADAPTER_CONTRACT_VERSION}`);
  }
  if (typeof adapter.enumerateCombos !== "function") throw new Error("adapter.enumerateCombos required");
  if (typeof adapter.captureCombo !== "function") throw new Error("adapter.captureCombo required");
  return true;
}

export async function loadAdapter(path) {
  const mod = await import(path);
  const adapter = mod.default ?? mod;
  assertAdapterContract(adapter);
  return adapter;
}

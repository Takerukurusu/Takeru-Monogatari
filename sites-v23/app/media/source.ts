// Server route only. A private deployment may provide the vehicle photograph
// from an immutable server-side source. Never place private bytes in public/.
// The public source does not include or return a personal asset.
export async function configuredVehiclePhoto():Promise<Uint8Array<ArrayBuffer>|null>{return null}

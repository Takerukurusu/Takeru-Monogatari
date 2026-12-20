// Call only after the gateway has authenticated the request.
export function isOwner(identity, owner) {
  return typeof owner === 'string' && owner.trim().length > 0 && identity === owner;
}

export function channelsReady(owner, webIdentity, toolIdentity) {
  return isOwner(webIdentity, owner) && isOwner(toolIdentity, owner);
}

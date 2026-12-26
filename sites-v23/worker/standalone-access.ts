import { createRemoteJWKSet, jwtVerify } from "jose";

type BackupAccessConfig = {
  MOU_BACKUP_MODE?: string;
  MOU_ACCESS_TEAM_DOMAIN?: string;
  MOU_ACCESS_AUD?: string;
  MOU_ACCESS_OWNER_EMAIL?: string;
  MOU_ACCESS_OWNER_ID?: string;
};
type Verify = typeof jwtVerify;
const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

// Only the deployment configuration chooses the issuer/key endpoint, never the token.
export async function authorizeBackupRequest(
  request: Request, env: BackupAccessConfig, verify: Verify = jwtVerify,
  keySetOverride?: ReturnType<typeof createRemoteJWKSet>,
): Promise<Request | null> {
  const issuer = env.MOU_ACCESS_TEAM_DOMAIN?.trim();
  const audience = env.MOU_ACCESS_AUD?.trim();
  const ownerEmail = env.MOU_ACCESS_OWNER_EMAIL?.trim().toLowerCase();
  const ownerId = env.MOU_ACCESS_OWNER_ID?.trim();
  const token = request.headers.get("cf-access-jwt-assertion");
  if (env.MOU_BACKUP_MODE !== "1" || !issuer ||
      !/^https:\/\/[a-z0-9][a-z0-9-]*\.cloudflareaccess\.com$/.test(issuer) ||
      !audience || !ownerEmail || !ownerId || !token || token.length > 16384) return null;
  try {
    let keys = keySetOverride ?? keySets.get(issuer);
    if (!keys) {
      keys = createRemoteJWKSet(new URL(issuer + "/cdn-cgi/access/certs"), { timeoutDuration: 5000 });
      keySets.set(issuer, keys);
    }
    const { payload } = await verify(token, keys, {
      algorithms: ["RS256"], issuer, audience, requiredClaims: ["exp", "iat", "sub", "email"],
    });
    if (typeof payload.email !== "string" || payload.email.trim().toLowerCase() !== ownerEmail) return null;
    const headers = new Headers(request.headers);
    // Never let incoming headers impersonate the Sites gateway on standalone hosting.
    for (const name of [...headers.keys()]) {
      if (name.startsWith("oai-authenticated-user-") || name === "cf-access-authenticated-user-email" ||
          name === "cf-access-jwt-assertion") headers.delete(name);
    }
    headers.set("oai-authenticated-user-id", ownerId);
    headers.set("oai-authenticated-user-email", ownerEmail);
    return new Request(request, { headers });
  } catch {
    return null;
  }
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { authorizeBackupRequest } from "../sites-v23/worker/standalone-access.ts";
import { generateKeyPair, exportJWK, SignJWT, createLocalJWKSet, jwtVerify } from "../sites-v23/node_modules/jose/dist/webapi/index.js";

const issuer = "https://fixture.cloudflareaccess.com";
const env = { MOU_BACKUP_MODE:"1", MOU_ACCESS_TEAM_DOMAIN:issuer, MOU_ACCESS_AUD:"fixture-aud",
  MOU_ACCESS_OWNER_EMAIL:"owner@example.test", MOU_ACCESS_OWNER_ID:"test-owner" };
const { privateKey, publicKey } = await generateKeyPair("RS256");
const jwk = await exportJWK(publicKey); jwk.kid = "fixture";
const keys = createLocalJWKSet({ keys:[jwk] });
const { privateKey:otherKey } = await generateKeyPair("RS256");
const token = (claim={}, key=privateKey) => {
  const now = Math.floor(Date.now()/1000);
  return new SignJWT({ iss:issuer, aud:"fixture-aud", sub:"fixture-sub", email:"owner@example.test", iat:now, exp:now+60, ...claim })
    .setProtectedHeader({alg:"RS256",kid:"fixture"}).sign(key);
};
const request = (jwt) => new Request("https://fixture.test/mcp", { method:"POST", body:"{}", headers:{
  "oai-authenticated-user-id":"forged-owner","oai-authenticated-user-email":"forged@example.test",
  "oai-authenticated-user-full-name":"Forged", "cf-access-authenticated-user-email":"owner@example.test",
  ...(jwt ? {"cf-access-jwt-assertion":jwt}:{}),
}});
const check = (jwt, config=env) => authorizeBackupRequest(request(jwt),config,jwtVerify,keys);
test("missing JWT despite spoofed gateway and email headers is refused",async()=>assert.equal(await check(),null));
test("valid JWT gives configured identity, not caller-provided headers",async()=>{
  const r=await check(await token());
  assert.ok(r);assert.equal(r.headers.get("oai-authenticated-user-id"),"test-owner");
  assert.equal(r.headers.get("oai-authenticated-user-email"),"owner@example.test");
  assert.equal(r.headers.get("oai-authenticated-user-full-name"),null);
  assert.equal(r.headers.get("cf-access-authenticated-user-email"),null);
  assert.equal(r.headers.get("cf-access-jwt-assertion"),null);
  assert.equal(await r.text(),"{}");
});
for (const [name,claim] of [["wrong audience",{aud:"other"}],["wrong issuer",{iss:"https://other.cloudflareaccess.com"}],
  ["wrong owner",{email:"other@example.test"}],["expired",{exp:1}],["not yet valid",{nbf:Math.floor(Date.now()/1000)+1000}],
  ["missing expiry",{exp:undefined}],["missing subject",{sub:undefined}]]) {
  test(name,async()=>assert.equal(await check(await token(claim)),null));
}
test("wrong cryptographic key",async()=>assert.equal(await check(await token({},otherKey)),null));
test("bad token",async()=>assert.equal(await check("not.jwt.valid"),null));
test("missing/invalid configuration fails closed",async()=>{
  const jwt=await token();
  for(const config of [{...env,MOU_ACCESS_AUD:""},{...env,MOU_BACKUP_MODE:""},{...env,MOU_ACCESS_OWNER_ID:""},{...env,MOU_ACCESS_TEAM_DOMAIN:"https://evil.example.test"}])
    assert.equal(await check(jwt,config),null);
});

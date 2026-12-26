import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {auditFixtureClient} from "../sites-v23/scripts/audit-ci-client.mjs";

function fixture(run) {
  const root = mkdtempSync(join(tmpdir(), "mou-client-audit-test-"));
  const output=join(root,"client");
  mkdirSync(output);
  try { return run(output); } finally { rmSync(root,{recursive:true,force:true}); }
}
const check=output=>auditFixtureClient({enabled:true,output,stdio:"pipe"});
test("nonfixture builds do not invoke the scanner",()=>{
  const result=auditFixtureClient({enabled:false,output:"/does-not-exist"});
  assert.deepEqual(result,{skipped:true,status:0});
});
test("clean fixture output passes",()=>fixture(output=>{
  writeFileSync(join(output,"app.js"),"console.log('fictional')");
  const result=check(output);
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/['"]unsupported['"]:\s*0/);
}));
test("source map file blocks fixture build",()=>fixture(output=>{
  writeFileSync(join(output,"app.js"),"console.log('fictional')");
  writeFileSync(join(output,"app.js.map"),"{}");
  const result=check(output);assert.notEqual(result.status,0);assert.match(result.stdout,/['"]unsupported['"]:\s*1/);
}));
test("sourceMappingURL inline directive blocks fixture build",()=>fixture(output=>{
  writeFileSync(join(output,"app.js"),"console.log('fictional');\n//# sourceMappingURL=app.js.map");
  const result=check(output);assert.notEqual(result.status,0);assert.match(result.stdout,/['"]unsupported['"]:\s*1/);
}));
test("archive suffix and magic block even if name disguises archives",()=>fixture(output=>{
  writeFileSync(join(output,"app.js"),"console.log('fictional')");
  writeFileSync(join(output,"opaque.gz"),Buffer.from([1,2,3]));
  writeFileSync(join(output,"fake.txt"),Buffer.from([0x1f,0x8b,0x08]));
  const result=check(output);assert.notEqual(result.status,0);assert.match(result.stdout,/['"]unsupported['"]:\s*2/);
}));
test("missing or empty client output fails closed",()=>fixture(output=>{
  assert.notEqual(check(output).status,0);assert.notEqual(check(join(output,"missing")).status,0);
}));
test("synthetic inventory sentinel cannot appear in output",()=>fixture(output=>{
  writeFileSync(join(output,"app.js"),"FICTIONAL-CI-MARKER-NOT-IN-OUTPUT-20261227");
  const result=check(output);assert.notEqual(result.status,0);assert.match(result.stdout,/['"]text_matches['"]:\s*1/);
}));

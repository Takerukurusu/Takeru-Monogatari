// Lets plain Node run tests against app code that uses bundler-style
// extensionless imports ("./data"). Test-only; the app build is untouched.
// Usage: node --import ./tools/ts-resolve-hook.mjs --test tools/test_module_adapter.mjs
import { register } from "node:module"

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (/^\\.\\.?\\//.test(specifier) && !/\\.[a-z]+$/i.test(specifier)) {
    for (const ext of [".ts", ".tsx", ".js", ".mjs"]) {
      try { return await next(specifier + ext, context) } catch {}
    }
  }
  return next(specifier, context)
}`),
)

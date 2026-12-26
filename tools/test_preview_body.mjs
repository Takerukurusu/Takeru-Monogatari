// Local streams only. No preview host, network requests, tools or credentials.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readBounded } from "../sites-v23/scripts/connector-preview/host-binding.mjs"

test("preview input counts UTF-8 bytes, including split characters", async () => {
  const bytes = new TextEncoder().encode("成田")
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes.subarray(0, 2))
      controller.enqueue(bytes.subarray(2))
      controller.close()
    },
  })
  assert.equal(await readBounded(new Response(body), 6), "成田")
  await assert.rejects(readBounded(new Response(bytes), 5), { type: "entity.too.large" })
})

test("preview reader rejects missing bodies and invalid UTF-8", async () => {
  await assert.rejects(readBounded(new Response(null), 64), /Missing body/)
  await assert.rejects(readBounded(new Response(new Uint8Array([0xc3])), 64), TypeError)
})

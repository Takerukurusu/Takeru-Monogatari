// Shared request-body shape checks for the /api and /mcp routes.
// Valid JSON is not necessarily a valid request: `null`, arrays and
// primitives must be rejected before any destructuring or store access.
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const isValidId = (value: unknown): value is string | number | null =>
  value === null || typeof value === "string" || (typeof value === "number" && Number.isFinite(value))

export type McpRequest = {
  method: string
  id: string | number | null
  params?: Record<string, unknown>
}

// Returns the parsed request, or {errorId} for an Invalid Request
// (JSON-RPC -32600). errorId echoes the id only when it is a valid
// JSON-RPC id type (string/number/null); otherwise it is null.
export function parseMcpRequest(body: unknown): McpRequest | { errorId: string | number | null } {
  if (!isRecord(body)) return { errorId: null }
  const id = body.id === undefined ? null : body.id
  if (!isValidId(id)) return { errorId: null }
  if (typeof body.method !== "string") return { errorId: id }
  if (body.params !== undefined && !isRecord(body.params)) return { errorId: id }
  return { method: body.method, id, params: body.params as Record<string, unknown> | undefined }
}

// Shared sensitive-text guard. This is the exact rule store.ts has always
// applied to saved text fields; it lives here as a pure function so the
// media upload route can check a freshly generated photo id against the
// same rule before writing anything. Do not relax it for ids: a random
// UUID whose digits happen to look like a long sensitive number would be
// rejected when the photo record is saved, so generation retries instead.
export const safeText = (v: string) =>
  !/(?:\d[ -]*){10}|[a-z]{2}\d{8}[a-z]{2}|\b[a-z]\d{8}\b|\b[a-z]{2}\d{7}\b|(?:密码|口令|暗証番号|PIN码?|银行卡号|個人番号|my number)\s*[:：=是]/i.test(
    v.normalize("NFKC"),
  )

const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

// Returns a canonical UUID v4 that also passes safeText, or null after a
// bounded number of attempts. Callers must not write storage on null.
export function newSafeMediaId(
  generate: () => string = () => crypto.randomUUID(),
  attempts = 32,
): string | null {
  for (let i = 0; i < attempts; i++) {
    const id = generate()
    if (uuidV4.test(id) && safeText(id)) return id
  }
  return null
}

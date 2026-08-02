/**
 * Tags Normalization Utility
 *
 * Root cause: SQLite cannot store native arrays. The Prisma schema defines
 * `tags` as `String @default("[]")`, so the database column always holds a
 * JSON-encoded string (e.g. `'["Billing","Bug"]'` or `'[]'`).
 * Prisma returns the raw string to the application layer — never a string[].
 *
 * This module is the single source of truth for converting between the two
 * representations:
 *   - `normalizeTags`  : any → string[]   (used when READING from DB / client)
 *   - `serializeTags`  : string[] → string (used when WRITING to DB)
 */

/**
 * Convert any incoming tags value into a guaranteed `string[]`.
 *
 * Handles all observed shapes:
 *   - Already a string[]:        ["Billing", "Bug"] → ["Billing", "Bug"]
 *   - JSON string array:         '["Billing","Bug"]' → ["Billing", "Bug"]
 *   - JSON string empty:         '[]'                → []
 *   - Comma-separated string:    "Billing, Bug"      → ["Billing", "Bug"]
 *   - Empty string:              ""                  → []
 *   - null / undefined:                              → []
 *   - Anything else unexpected:                      → []
 */
export function normalizeTags(tags: unknown): string[] {
  // Already a proper array — filter out any non-string members defensively
  if (Array.isArray(tags)) {
    return tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0);
  }

  if (typeof tags === 'string') {
    const trimmed = tags.trim();

    // Empty string
    if (trimmed === '' || trimmed === '[]') return [];

    // Try JSON parse first (covers the canonical DB format)
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.filter((t): t is string => typeof t === 'string' && t.trim().length > 0);
        }
      } catch {
        // Fall through to comma-split
      }
    }

    // Comma-separated fallback (e.g. manually entered data or old imports)
    return trimmed
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
  }

  return [];
}

/**
 * Serialize a string[] into the canonical DB format.
 * Always use this before writing `tags` to Prisma.
 */
export function serializeTags(tags: string[]): string {
  return JSON.stringify(tags);
}

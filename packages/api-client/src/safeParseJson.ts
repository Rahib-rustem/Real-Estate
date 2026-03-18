/**
 * Safe JSON parse - prevents "Unexpected end of JSON input" during build when API returns empty body.
 */
export function safeParseJson(data: unknown): unknown {
  if (data == null || data === '') return {};
  if (typeof data !== 'string') return data;
  const trimmed = String(data).trim();
  if (trimmed === '') return {};
  try {
    return JSON.parse(data as string);
  } catch {
    return {};
  }
}

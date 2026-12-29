/**
 * Escapes only what a cookie value cannot hold: `;` ends the value, control characters are rejected,
 * and whitespace at either end is trimmed. The rest stays readable.
 */
export function encodeCookieValue(value: string): string {
  return value.replace(/[%;\p{Cc}]|^\s|\s$/gu, (char) => encodeURIComponent(char))
}

export function decodeCookieValue(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    // A bare `%` written before values were escaped.
    return value
  }
}

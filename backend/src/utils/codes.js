import crypto from 'node:crypto';

// No 0/O or 1/I/L, so codes are easy to read aloud at the front desk.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** generateCode('BK') -> "BK-7KQ2MX9A" */
export function generateCode(prefix, length = 8) {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (const byte of bytes) code += ALPHABET[byte % ALPHABET.length];
  return `${prefix}-${code}`;
}

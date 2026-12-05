const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generate a deterministic, readable Payment Code (`PT XXXX`) for a RoomCycle.
 */
export function generatePaymentCode(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let code = '';
  let n = hash >>> 0;
  for (let i = 0; i < 4; i++) {
    code += ALPHABET[n % ALPHABET.length];
    n = Math.floor(n / ALPHABET.length) ^ ((hash >>> (i * 5)) & 0xff);
  }
  return `PT ${code}`;
}

/**
 * Extract normalized `PT XXXX` Payment Code from a bank transfer memo.
 */
export function extractPaymentCodeFromMemo(memo: string): string | null {
  if (!memo) return null;
  const match = memo.toUpperCase().match(/\bPT[\s\-_]?([A-Z0-9]{4,6})\b/);
  if (!match || !match[1]) return null;
  return `PT ${match[1]}`;
}

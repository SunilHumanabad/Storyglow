// Experience codes and addresses. Printed frames carry these addresses for good:
// never change the alphabet, the code length or the /x/ path.

/** 10 characters of Crockford base32 (digits and capitals without I, L, O or U). */
const CODE = /^[0-9A-HJKMNP-TV-Z]{10}$/;

const SITE = "https://storyglow-zeta.vercel.app";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // the 32 characters CODE allows

/** A new random code: 10 characters, 50 bits, from the platform's cryptographic random source. */
export function generateCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => ALPHABET[b & 31]).join("");
}

/** The code in its canonical uppercase form, or null if `input` is not a valid code. Letter case is ignored. */
export function normalizeCode(input: string): string | null {
  const code = input.toUpperCase();
  return CODE.test(code) ? code : null;
}

/** The experience's permanent public address. */
export const experienceUrl = (code: string) => `${SITE}/x/${code}`;

/**
 * What the printed QR code carries: the address in capitals. That fits the QR code's alphanumeric mode, which needs
 * a smaller symbol, so its squares are bigger at the same print size. The site serves /X/ as /x/.
 */
export const qrPayload = (code: string) => experienceUrl(code).toUpperCase();

const QR_PREFIX = `${SITE}/x/`.toUpperCase();

/** The experience code in a scanned Storyglow address, in either letter case; null for any other text. */
export function codeFromUrl(text: string): string | null {
  const upper = text.toUpperCase();
  return upper.startsWith(QR_PREFIX) ? normalizeCode(upper.slice(QR_PREFIX.length)) : null;
}

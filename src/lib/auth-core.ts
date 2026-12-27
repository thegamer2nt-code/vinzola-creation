/**
 * Edge-safe session cookie signing (no node:crypto imports) so both the
 * middleware and the server runtime can verify the same cookie.
 */
export const SESSION_COOKIE = "vc_session";
export const SESSION_COOKIE_ADMIN = "vc_admin_session";

const SECRET = process.env.SESSION_SECRET || "vinzola-creation-insecure-dev-secret";

function bufToBase64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

export async function hmacSign(value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return bufToBase64(sig);
}

export async function signValue(value: string): Promise<string> {
  return `${value}.${await hmacSign(value)}`;
}

export async function verifySigned(cookie: string | undefined | null): Promise<string | null> {
  if (!cookie) return null;
  const idx = cookie.lastIndexOf(".");
  if (idx <= 0) return null;
  const value = cookie.slice(0, idx);
  const sig = cookie.slice(idx + 1);
  const expected = await hmacSign(value);
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0 ? value : null;
}

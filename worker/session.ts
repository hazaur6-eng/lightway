const COOKIE = "lightway_admin";
const LIFETIME_SECONDS = 60 * 60 * 12;
const ATTRIBUTES = "Path=/api; HttpOnly; Secure; SameSite=Strict";

const encoder = new TextEncoder();

// The signing key is the admin password itself, so changing the password
// also signs every existing session out.
function signingKey(password: string) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function passwordMatches(given: string, expected: string) {
  // Hash first: timingSafeEqual needs inputs of equal length.
  const [a, b] = await Promise.all(
    [given, expected].map((value) =>
      crypto.subtle.digest("SHA-256", encoder.encode(value)),
    ),
  );
  return crypto.subtle.timingSafeEqual(a, b);
}

export async function createSessionCookie(password: string) {
  const expires = String(Math.floor(Date.now() / 1000) + LIFETIME_SECONDS);
  const signature = await crypto.subtle.sign(
    "HMAC",
    await signingKey(password),
    encoder.encode(expires),
  );
  const hex = [...new Uint8Array(signature)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `${COOKIE}=${expires}.${hex}; Max-Age=${LIFETIME_SECONDS}; ${ATTRIBUTES}`;
}

export const clearedSessionCookie = `${COOKIE}=; Max-Age=0; ${ATTRIBUTES}`;

export async function isAdmin(request: Request, password?: string) {
  if (!password) return false;
  const match = request.headers
    .get("Cookie")
    ?.match(/(?:^|;\s*)lightway_admin=(\d+)\.([0-9a-f]{64})(?:;|$)/);
  if (!match) return false;

  const [, expires, hex] = match;
  if (Number(expires) < Date.now() / 1000) return false;

  const signature = Uint8Array.from(hex.match(/../g) ?? [], (pair) =>
    Number.parseInt(pair, 16),
  );
  return crypto.subtle.verify(
    "HMAC",
    await signingKey(password),
    signature,
    encoder.encode(expires),
  );
}

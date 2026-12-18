// The key that makes a Convex function callable only by the Next.js server.
//
// Convex functions are public endpoints and the deployment URL is not a secret.
// The few writes that take no Clerk JWT (the organization and membership writes
// the Clerk webhook route makes after Svix verification) require a `serverKey`
// argument equal to CONVEX_SERVER_KEY, set on the Convex deployment
// (`npx convex env set CONVEX_SERVER_KEY ...`) and on the Next.js server.
// Without a key of 32 or more characters on the deployment every call is
// refused: it fails closed.

export const MIN_SERVER_KEY_LENGTH = 32;

/** Constant time in the inputs' contents: every character is compared. */
function keysMatch(given: string, expected: string): boolean {
  let diff = given.length ^ expected.length;
  const length = Math.max(given.length, expected.length);
  for (let i = 0; i < length; i += 1) diff |= (given.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  return diff === 0;
}

/** Throws "Unauthorized" unless `serverKey` equals the deployment's CONVEX_SERVER_KEY. */
export function requireServerKey(serverKey: unknown): void {
  const expected = (process.env.CONVEX_SERVER_KEY ?? "").trim();
  if (expected.length < MIN_SERVER_KEY_LENGTH || typeof serverKey !== "string" || !keysMatch(serverKey, expected)) {
    throw new Error("Unauthorized");
  }
}

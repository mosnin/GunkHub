/**
 * The one-shot "just signed in" flag that lets the preloader play exactly once
 * per sign-in: set by the product's sign-in callback, consumed by the app
 * shell, never present on a refresh or a later navigation.
 *
 * Two carriers, use whichever the product's sign-in can write:
 *  - a short-lived cookie (server callbacks: Next route handlers, Clerk/OIDC
 *    callbacks, Hono). Not HttpOnly, because the shell clears it from the client.
 *  - a sessionStorage key (SPAs that finish sign-in in the browser).
 *
 * The cookie carries no identity and no secret: its only meaning is "play the
 * preloader once". Max-Age is 60 s so an abandoned sign-in never replays it.
 */

export const PRELOADER_FLAG = "admetos_preloader";
export const PRELOADER_FLAG_MAX_AGE = 60;

/** Cookie options in the shape Next's `response.cookies.set()` takes. */
export const preloaderCookie = {
  name: PRELOADER_FLAG,
  value: "1",
  maxAge: PRELOADER_FLAG_MAX_AGE,
  path: "/",
  sameSite: "lax" as const,
  httpOnly: false,
};

/** A raw Set-Cookie header value, for servers without a cookie helper. */
export function preloaderSetCookieHeader(secure = true): string {
  return `${PRELOADER_FLAG}=1; Max-Age=${PRELOADER_FLAG_MAX_AGE}; Path=/; SameSite=Lax${secure ? "; Secure" : ""}`;
}

/** Client sign-in (SPAs): call right before navigating to the dashboard. */
export function setPreloaderFlag(): void {
  try {
    sessionStorage.setItem(PRELOADER_FLAG, String(Date.now()));
  } catch {
    // Storage disabled: the preloader simply does not play.
  }
}

/** True if the cookie is on the current document (server-rendered shells check it server side instead). */
export function hasPreloaderCookie(cookieHeader: string): boolean {
  return cookieHeader.split(/;\s*/).some((part) => part === `${PRELOADER_FLAG}=1`);
}

/** Removes both carriers. Call once the shell has decided to play. */
export function clearPreloaderFlag(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${PRELOADER_FLAG}=; Max-Age=0; Path=/; SameSite=Lax`;
  try {
    sessionStorage.removeItem(PRELOADER_FLAG);
  } catch {
    /* nothing to clear */
  }
}

/**
 * Client-only shells: read and clear in one step. Use it as a useState
 * initializer so the very first render already decides, with no flash of the
 * dashboard before the overlay:
 *
 *   const [play] = useState(consumePreloaderFlag);
 */
export function consumePreloaderFlag(): boolean {
  if (typeof document === "undefined") return false;
  let set = hasPreloaderCookie(document.cookie);
  try {
    const at = Number(sessionStorage.getItem(PRELOADER_FLAG));
    if (at && Date.now() - at < PRELOADER_FLAG_MAX_AGE * 1000) set = true;
  } catch {
    /* storage disabled */
  }
  if (set) clearPreloaderFlag();
  return set;
}

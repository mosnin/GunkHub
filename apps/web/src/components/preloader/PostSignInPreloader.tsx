"use client";

/**
 * The post-sign-in preloader. Plays once per sign-in, between the auth
 * callback and the dashboard, on top of the dashboard (which renders and
 * loads underneath the whole time).
 *
 *   1. the product mark settles in alone, centred, while its fill moves
 *      through the brand colours (1.1 s)
 *   2. it eases up and scales to 0.92 while "by Admetos" fades in below it;
 *      the two are stacked and never overlap (0.7 s)
 *   3. both fade into the dashboard together (0.4 s)
 *
 * If the dashboard is not `ready` when step 2 ends, it holds on the stack
 * with a very slow breathe for up to 6 s, then fades anyway.
 * Reduced motion: the final stack, static, then one 300 ms fade.
 *
 * Sizes are fixed by the kit (preloader.css): the product mark is 64 px tall
 * (56 px on a phone), the lockup 15 px with the Admetos mark at text height.
 *
 * Requires preloader.css. Colours come from props (pass the product's CSS
 * variables); the kit holds no product colour.
 */

import { useEffect, useState, type CSSProperties } from "react";

import { clearPreloaderFlag } from "./flag";

export type PostSignInPreloaderProps = {
  /** Play at all. From the one-shot flag (see flag.ts and the README). */
  play: boolean;
  /** The dashboard is ready to be seen (first data loaded). Defaults to true. */
  ready?: boolean;
  /** URL of the product logo as an SVG (or PNG with alpha). Its shape masks the moving colour. */
  logoSrc: string;
  /** Logo width / height. Default 1 (a square mark). The height is fixed by the kit. */
  logoAspect?: number;
  /**
   * URL of the real Admetos mark: serve admetos-mark-96.png (in this folder,
   * byte for byte from the Admetos accounts app) from the product's public
   * folder. Default "/admetos-mark-96.png".
   */
  admetosMarkSrc?: string;
  /** The product's name: the overlay's accessible label while it plays. */
  productName: string;
  /** Three or four brand colours, as CSS values: ["var(--brand-1)", ...]. */
  colors: readonly string[];
  /** Called once the overlay has faded out and unmounted. */
  onDone?: () => void;
};

type Phase = "logo" | "lockup" | "hold" | "out" | "done";

const LOGO_MS = 1100;
const CROSSFADE_MS = 700;
const OUT_MS = 400;
const HOLD_MAX_MS = 6000;
const REDUCED_MIN_MS = 700; // how long the static lockup shows at minimum
const REDUCED_OUT_MS = 300;

const reducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function PostSignInPreloader({
  play,
  ready = true,
  logoSrc,
  logoAspect = 1,
  admetosMarkSrc = "/admetos-mark-96.png",
  productName,
  colors,
  onDone,
}: PostSignInPreloaderProps) {
  const [phase, setPhase] = useState<Phase>(play ? "logo" : "done");
  const [reduced] = useState(reducedMotion);
  const [holdTimedOut, setHoldTimedOut] = useState(false);

  // The flag is consumed the moment the overlay mounts: a refresh never replays it.
  useEffect(() => {
    if (play) clearPreloaderFlag();
  }, [play]);

  // Fixed part of the timeline.
  useEffect(() => {
    if (phase === "logo") {
      const t = setTimeout(() => setPhase("lockup"), reduced ? REDUCED_MIN_MS : LOGO_MS);
      return () => clearTimeout(t);
    }
    if (phase === "lockup") {
      const t = setTimeout(() => setPhase("hold"), reduced ? 0 : CROSSFADE_MS);
      return () => clearTimeout(t);
    }
    if (phase === "out") {
      const t = setTimeout(() => setPhase("done"), reduced ? REDUCED_OUT_MS : OUT_MS);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [phase, reduced]);

  // Hold: wait for the dashboard, at most 6 s.
  useEffect(() => {
    if (phase !== "hold") return;
    const t = setTimeout(() => setHoldTimedOut(true), HOLD_MAX_MS);
    return () => clearTimeout(t);
  }, [phase]);
  useEffect(() => {
    if (phase === "hold" && (ready || holdTimedOut)) setPhase("out");
  }, [phase, ready, holdTimedOut]);

  useEffect(() => {
    if (phase === "done" && play) onDone?.();
  }, [phase]);

  if (phase === "done") return null;

  const stops = colors.length ? colors : ["currentColor"];
  const first = stops[0] ?? "currentColor";
  // c1 .. c4, then the first colour again, held for the last quarter so the
  // logo comes to rest on the product's primary colour.
  const sweep = [...stops, first]
    .map((c, i, all) => `${c} ${Math.round((i / (all.length - 1)) * 75)}%`)
    .concat(`${first} 100%`)
    .join(", ");

  const vars = {
    "--pl-logo-aspect": String(logoAspect),
    "--pl-sweep": `linear-gradient(90deg, ${sweep})`,
    "--pl-rest": first,
    "--pl-logo-mask": `url("${logoSrc}")`,
  } as CSSProperties;

  return (
    <div
      className="pl"
      data-phase={phase}
      data-reduced={reduced || undefined}
      style={vars}
      role="status"
      aria-label={`Opening ${productName}`}
    >
      <div className="pl-stage" aria-hidden="true">
        <div className="pl-logo">
          <div className="pl-logo-fill" />
        </div>
        <div className="pl-lockup">
          <span className="pl-by">by</span>
          <img className="pl-mark" src={admetosMarkSrc} width={15} height={15} alt="" decoding="async" />
          <span className="pl-name">Admetos</span>
        </div>
      </div>
    </div>
  );
}

import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

import { preloaderCookie } from '@/components/preloader/flag'

/**
 * Where Clerk lands after a sign-in or sign-up completes: marks the next
 * dashboard paint as the first one of this sign-in, so the preloader plays
 * once, then goes to the dashboard. The cookie carries no identity.
 */
export function GET(req: Request) {
  const { userId } = auth()
  const res = NextResponse.redirect(new URL(userId ? '/dashboard' : '/sign-in', req.url))
  if (userId) res.cookies.set(preloaderCookie)
  return res
}

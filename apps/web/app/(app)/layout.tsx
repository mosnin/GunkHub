import { auth } from '@clerk/nextjs/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { AppShell } from '@/components/layout/AppShell'
import { PRELOADER_FLAG } from '@/components/preloader/flag'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { userId } = auth()

  if (!userId) {
    redirect('/sign-in')
  }

  // Set once by /api/auth/signed-in: the first paint after a sign-in plays the preloader.
  const preload = cookies().get(PRELOADER_FLAG)?.value === '1'

  return <AppShell preload={preload}>{children}</AppShell>
}

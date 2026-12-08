'use client'

import { Sidebar } from './Sidebar'

import { PostSignInPreloader } from '@/components/preloader/PostSignInPreloader'

interface AppShellProps {
  children: React.ReactNode
  /** True on the first paint after a sign-in. */
  preload?: boolean
}

export function AppShell({ children, preload = false }: AppShellProps) {
  return (
    <div className="flex h-screen bg-neutral-950 overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
      <PostSignInPreloader
        play={preload}
        logoSrc="/logo-mark.svg"
        productName="Agent Flight Recorder"
        colors={['var(--brand-1)', 'var(--brand-2)', 'var(--brand-3)']}
      />
    </div>
  )
}

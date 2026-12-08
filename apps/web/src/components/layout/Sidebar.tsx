'use client'

import { UserButton } from '@clerk/nextjs'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import type { JiggiconComponent } from 'jiggicons-react'

import { Cpu, Folder, Grid, LayoutColumnTwo, Play, Settings } from '@/components/jiggicons'
import { cn } from '@/lib/utils'

interface NavItem {
  label: string
  href: string
  icon: JiggiconComponent
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: Grid },
  { label: 'Projects', href: '/projects', icon: Folder },
  { label: 'Agents', href: '/agents', icon: Cpu },
  { label: 'Runs', href: '/runs', icon: Play },
  { label: 'Compare', href: '/diff', icon: LayoutColumnTwo },
  { label: 'Settings', href: '/settings', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-[220px] border-r border-neutral-800 bg-neutral-950 flex flex-col py-4 px-3 shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-2 mb-6">
        <div className="w-7 h-7 rounded bg-neutral-800 border border-neutral-700 flex items-center justify-center shrink-0">
          <span className="text-xs font-bold font-mono text-neutral-100">AFR</span>
        </div>
        <span className="text-xs text-neutral-500 leading-tight">Agent Flight Recorder</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 flex flex-col gap-0.5">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-2.5 px-2 py-2 rounded-md text-sm transition-colors duration-100',
                isActive
                  ? 'bg-neutral-800 text-white'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50'
              )}
            >
              <item.icon size={16} variant={isActive ? 'solid' : 'outline'} className="shrink-0" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div className="mt-4 px-2 flex items-center gap-2.5">
        <UserButton afterSignOutUrl="/sign-in" />
      </div>
    </aside>
  )
}

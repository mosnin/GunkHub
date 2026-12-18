/**
 * Actions the cron schedules must be internal. A public action is callable by
 * anyone who knows the deployment URL, and verifyRecentRuns sends
 * INTERNAL_VERIFY_SECRET to the web app's verify route for each run it checks,
 * so a public one lets any caller start that sweep at will.
 *
 * convex/server is replaced so each export records which constructor made it.
 */

import { describe, expect, it, vi } from 'vitest'

vi.mock('convex/server', () => {
  const tag = (visibility: string) => (definition: object) => ({ ...definition, visibility })
  return {
    query: tag('public'),
    mutation: tag('public'),
    action: tag('public'),
    internalQuery: tag('internal'),
    internalMutation: tag('internal'),
    internalAction: tag('internal'),
    makeFunctionReference: (name: string) => name,
  }
})
vi.mock('convex/values', () => {
  const any = () => ({})
  return {
    v: new Proxy({}, { get: () => any }),
  }
})

describe('scheduled actions', () => {
  it('verifyRecentRuns is internal', async () => {
    const mod = (await import('../../convex/projection_verify.js')) as Record<string, { visibility?: string }>
    expect(mod.verifyRecentRuns?.visibility).toBe('internal')
  })

  it('reverifyRun stays public, since members call it from the run page', async () => {
    const mod = (await import('../../convex/projection_verify.js')) as Record<string, { visibility?: string }>
    expect(mod.reverifyRun?.visibility).toBe('public')
  })
})

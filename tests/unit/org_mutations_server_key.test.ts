/**
 * The organization and membership writes are called only by the Clerk webhook
 * route (after Svix verification) and take no Clerk JWT. Convex functions are
 * public endpoints and the deployment URL is not a secret, so each of these
 * mutations must require the server key the Next.js server holds. Without it,
 * anyone could create an organization or make themselves its admin.
 *
 * The handlers run here against an in-memory table; convex/server is replaced
 * by an identity wrapper so the registered definition can be called directly.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('convex/server', () => ({
  query: (definition: unknown) => definition,
  mutation: (definition: unknown) => definition,
}))
vi.mock('convex/values', () => {
  const any = () => ({})
  return { v: { string: any, id: any, optional: any, union: any, literal: any } }
})

type Row = Record<string, unknown> & { _id: string }
type Handler = (ctx: unknown, args: Record<string, unknown>) => Promise<unknown>

const KEY = 'k'.repeat(40)

function fakeCtx() {
  const tables: Record<string, Row[]> = { organizations: [], user_memberships: [] }
  let next = 0
  const query = (table: string) => {
    const eq: Record<string, unknown> = {}
    const q = { eq: (field: string | { field: string }, value: unknown) => ((eq[typeof field === 'string' ? field : field.field] = value), q), field: (name: string) => ({ field: name }) }
    const hits = () => tables[table]!.filter((r) => Object.entries(eq).every(([k, val]) => r[k] === val))
    const chain = {
      withIndex: (_name: string, build: (q: unknown) => unknown) => (build(q), chain),
      filter: (build: (q: unknown) => unknown) => (build(q), chain),
      unique: async () => hits()[0] ?? null,
    }
    return chain
  }
  const ctx = {
    db: {
      query,
      get: async (id: string) => Object.values(tables).flat().find((r) => r._id === id) ?? null,
      insert: async (table: string, value: Record<string, unknown>) => {
        const _id = `${table}_${++next}`
        tables[table]!.push({ ...value, _id })
        return _id
      },
      patch: async (id: string, value: Record<string, unknown>) => {
        Object.assign(Object.values(tables).flat().find((r) => r._id === id)!, value)
      },
    },
  }
  return { ctx, tables }
}

async function load() {
  return (await import('../../convex/organizations')) as unknown as Record<string, { handler: Handler }>
}

beforeEach(() => {
  vi.stubEnv('CONVEX_SERVER_KEY', KEY)
})
afterEach(() => {
  vi.unstubAllEnvs()
})

describe('organization writes require the server key', () => {
  const calls = {
    upsertOrganization: { clerkOrgId: 'org_victim', name: 'Taken', slug: 'taken' },
    createOrganization: { clerkOrgId: 'org_victim', name: 'Taken', slug: 'taken' },
    upsertMembership: { clerkUserId: 'user_attacker', clerkOrgId: 'org_victim', role: 'admin' },
  } as const

  for (const [name, args] of Object.entries(calls)) {
    it(`${name} refuses a call without the key, or with a wrong one, before touching data`, async () => {
      const fns = await load()
      const { ctx, tables } = fakeCtx()
      tables.organizations!.push({ _id: 'org_1', clerkOrgId: 'org_victim', name: 'Victim', slug: 'victim', plan: 'pro' })
      await expect(fns[name]!.handler(ctx, { ...args })).rejects.toThrow('Unauthorized')
      await expect(fns[name]!.handler(ctx, { ...args, serverKey: 'w'.repeat(40) })).rejects.toThrow('Unauthorized')
      expect(tables.organizations).toEqual([{ _id: 'org_1', clerkOrgId: 'org_victim', name: 'Victim', slug: 'victim', plan: 'pro' }])
      expect(tables.user_memberships).toEqual([])
    })
  }

  it('fails closed when Convex has no key configured', async () => {
    vi.stubEnv('CONVEX_SERVER_KEY', '')
    const fns = await load()
    const { ctx } = fakeCtx()
    await expect(fns.upsertOrganization!.handler(ctx, { ...calls.upsertOrganization, serverKey: '' })).rejects.toThrow('Unauthorized')
  })

  it('accepts the webhook route holding the key', async () => {
    const fns = await load()
    const { ctx, tables } = fakeCtx()
    await fns.upsertOrganization!.handler(ctx, { ...calls.upsertOrganization, serverKey: KEY })
    await fns.upsertMembership!.handler(ctx, { ...calls.upsertMembership, serverKey: KEY })
    expect(tables.organizations).toHaveLength(1)
    expect(tables.user_memberships).toMatchObject([{ clerkUserId: 'user_attacker', role: 'admin' }])
  })
})

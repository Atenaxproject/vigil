import { describe, expect, it } from 'vitest'
import { createDemoClient } from './client'
import { buildDemoStore } from './seed'

describe('demo query builder', () => {
  it('filters, orders and limits seeded rows', async () => {
    const db = createDemoClient(buildDemoStore())
    const { data, error } = await db
      .from('public_missing_persons')
      .select('*')
      .not('estado', 'is', null)
      .eq('status', 'missing')
      .order('created_at', { ascending: false })
      .limit(3)
    expect(error).toBeNull()
    const rows = data as { status: string; created_at: string }[]
    expect(rows).toHaveLength(3)
    expect(rows.every((r) => r.status === 'missing')).toBe(true)
    expect(rows[0].created_at >= rows[1].created_at).toBe(true)
  })

  it('public views never carry contact details', async () => {
    const db = createDemoClient(buildDemoStore())
    const { data } = await db.from('public_missing_persons').select('*')
    for (const row of data as Record<string, unknown>[]) {
      expect(row).not.toHaveProperty('contact_name')
      expect(row).not.toHaveProperty('contact_phone')
    }
  })

  it('supports or(), ilike, single and counts', async () => {
    const db = createDemoClient(buildDemoStore())
    const { data } = await db.from('public_missing_persons').select('*').or('full_name.ilike.%ejemplo%,municipio.ilike.%ejemplo%')
    expect((data as unknown[]).length).toBeGreaterThan(0)
    const one = await db.from('platform_settings').select('value').eq('key', 'servicios_public_enabled').maybeSingle()
    expect(one.data).toEqual({ key: 'servicios_public_enabled', value: true })
    const none = await db.from('platform_settings').select('value').eq('key', 'nope').single()
    expect(none.error).not.toBeNull()
    const c = await db.from('service_reports').select('*', { count: 'exact', head: true }).eq('reporter_hash', 'demo')
    expect(c.count).toBeGreaterThan(0)
    expect(c.data).toBeNull()
  })

  it('server writes land in a throwaway store only', async () => {
    const store = buildDemoStore()
    const db = createDemoClient(store)
    const ins = await db.from('community_wall').insert({ author_name: 'x', message: 'hola' }).select().single()
    expect((ins.data as { id: string }).id).toMatch(/^0{8}-/)
    expect(store.community_wall).toHaveLength(5)
    const fresh = buildDemoStore()
    expect(fresh.community_wall).toHaveLength(4)
  })

  it('auth is off and realtime is a no-op', async () => {
    const db = createDemoClient(buildDemoStore())
    expect((await db.auth.getUser()).data.user).toBeNull()
    expect((await db.auth.signInWithOtp()).error).not.toBeNull()
    expect(db.channel().on().subscribe()).toBeTruthy()
  })
})

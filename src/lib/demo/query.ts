// Minimal in-memory stand-in for the Supabase query builder, covering the
// calls Vigil makes (see docs/build-process/93-demo-mode.md). Reads filter,
// sort and page seeded rows. Writes apply only to the store they were given;
// the server hands each request a throwaway store, so nothing persists there.
export type Row = Record<string, unknown>
export type Store = Record<string, Row[]>

type Pred = (row: Row) => boolean
type Result = { data: unknown; error: { message: string } | null; count: number | null; status: number }

function likeToRegExp(pattern: string, insensitive: boolean): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.')
  return new RegExp(`^${escaped}$`, insensitive ? 'i' : '')
}

function parseValue(raw: string): unknown {
  if (raw === 'null') return null
  if (raw === 'true') return true
  if (raw === 'false') return false
  return raw
}

function loose(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a == null || b == null) return a == b
  return String(a) === String(b)
}

function cmp(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0
  if (a == null) return -1
  if (b == null) return 1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  const na = Number(a)
  const nb = Number(b)
  if (!Number.isNaN(na) && !Number.isNaN(nb) && String(a).trim() !== '' && String(b).trim() !== '') return na - nb
  return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0
}

export function opPredicate(col: string, op: string, value: unknown): Pred {
  const get = (r: Row) => r[col]
  switch (op) {
    case 'eq':
      return (r) => loose(get(r), value)
    case 'neq':
      return (r) => !loose(get(r), value)
    case 'gt':
      return (r) => cmp(get(r), value) > 0
    case 'gte':
      return (r) => cmp(get(r), value) >= 0
    case 'lt':
      return (r) => cmp(get(r), value) < 0
    case 'lte':
      return (r) => cmp(get(r), value) <= 0
    case 'is':
      return (r) => (value === null ? get(r) == null : get(r) === value)
    case 'like':
      return (r) => likeToRegExp(String(value), false).test(String(get(r) ?? ''))
    case 'ilike':
      return (r) => likeToRegExp(String(value), true).test(String(get(r) ?? ''))
    case 'in': {
      const list = Array.isArray(value)
        ? value
        : String(value).replace(/^\(|\)$/g, '').split(',').map((s) => parseValue(s.trim().replace(/^"|"$/g, '')))
      return (r) => list.some((v) => loose(get(r), v))
    }
    case 'cs':
    case 'contains':
      return (r) => {
        const have = get(r)
        const want = Array.isArray(value) ? value : [value]
        return Array.isArray(have) && want.every((w) => have.some((h) => loose(h, w)))
      }
    default:
      return () => true
  }
}

function parseOr(expr: string): Pred {
  const parts: string[] = []
  let depth = 0
  let cur = ''
  for (const ch of expr) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) {
      parts.push(cur)
      cur = ''
    } else cur += ch
  }
  if (cur) parts.push(cur)
  const preds = parts.map((p) => {
    const m = p.match(/^([^.]+)\.(not\.)?([a-z]+)\.(.*)$/)
    if (!m) return () => false
    const base = opPredicate(m[1], m[3], parseValue(m[4]))
    return m[2] ? (r: Row) => !base(r) : base
  })
  return (r) => preds.some((p) => p(r))
}

let seq = 0
function newId(): string {
  seq += 1
  const rand = Math.random().toString(16).slice(2, 10).padEnd(8, '0')
  return `00000000-0000-4000-8000-${rand}${String(seq).padStart(4, '0')}`
}

export class DemoQuery implements PromiseLike<Result> {
  private preds: Pred[] = []
  private orders: { col: string; asc: boolean }[] = []
  private lim: number | null = null
  private from = 0
  private to: number | null = null
  private mode: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select'
  private payload: Row[] = []
  private patch: Row = {}
  private singleMode: 'one' | 'maybe' | null = null
  private wantCount = false
  private headOnly = false

  constructor(private store: Store, private table: string) {}

  select(_cols?: string, opts?: { count?: string; head?: boolean }) {
    if (opts?.count) this.wantCount = true
    if (opts?.head) this.headOnly = true
    return this
  }
  insert(rows: Row | Row[]) {
    this.mode = 'insert'
    this.payload = Array.isArray(rows) ? rows : [rows]
    return this
  }
  upsert(rows: Row | Row[]) {
    this.mode = 'upsert'
    this.payload = Array.isArray(rows) ? rows : [rows]
    return this
  }
  update(patch: Row) {
    this.mode = 'update'
    this.patch = patch
    return this
  }
  delete() {
    this.mode = 'delete'
    return this
  }
  eq(c: string, v: unknown) { this.preds.push(opPredicate(c, 'eq', v)); return this }
  neq(c: string, v: unknown) { this.preds.push(opPredicate(c, 'neq', v)); return this }
  gt(c: string, v: unknown) { this.preds.push(opPredicate(c, 'gt', v)); return this }
  gte(c: string, v: unknown) { this.preds.push(opPredicate(c, 'gte', v)); return this }
  lt(c: string, v: unknown) { this.preds.push(opPredicate(c, 'lt', v)); return this }
  lte(c: string, v: unknown) { this.preds.push(opPredicate(c, 'lte', v)); return this }
  is(c: string, v: unknown) { this.preds.push(opPredicate(c, 'is', v)); return this }
  like(c: string, v: unknown) { this.preds.push(opPredicate(c, 'like', v)); return this }
  ilike(c: string, v: unknown) { this.preds.push(opPredicate(c, 'ilike', v)); return this }
  in(c: string, v: unknown[]) { this.preds.push(opPredicate(c, 'in', v)); return this }
  contains(c: string, v: unknown) { this.preds.push(opPredicate(c, 'cs', v)); return this }
  match(obj: Row) {
    for (const [k, v] of Object.entries(obj)) this.preds.push(opPredicate(k, 'eq', v))
    return this
  }
  not(c: string, op: string, v: unknown) {
    const p = opPredicate(c, op, v)
    this.preds.push((r) => !p(r))
    return this
  }
  filter(c: string, op: string, v: unknown) {
    const neg = op.startsWith('not.')
    const p = opPredicate(c, neg ? op.slice(4) : op, typeof v === 'string' ? parseValue(v) : v)
    this.preds.push(neg ? (r) => !p(r) : p)
    return this
  }
  or(expr: string) { this.preds.push(parseOr(expr)); return this }
  textSearch(c: string, q: string) { this.preds.push(opPredicate(c, 'ilike', `%${q}%`)); return this }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, asc: opts?.ascending !== false })
    return this
  }
  limit(n: number) { this.lim = n; return this }
  range(a: number, b: number) { this.from = a; this.to = b; return this }
  returns() { return this }
  abortSignal() { return this }
  throwOnError() { return this }
  maybeSingle() { this.singleMode = 'maybe'; return this }
  single() { this.singleMode = 'one'; return this }

  private rows(): Row[] {
    if (!this.store[this.table]) this.store[this.table] = []
    return this.store[this.table]
  }

  private run(): Result {
    const all = this.rows()
    let out: Row[]
    if (this.mode === 'insert' || this.mode === 'upsert') {
      const now = new Date().toISOString()
      out = this.payload.map((r) => ({ id: newId(), created_at: now, updated_at: now, ...r }))
      all.unshift(...out)
    } else if (this.mode === 'update') {
      out = all.filter((r) => this.preds.every((p) => p(r)))
      for (const r of out) Object.assign(r, this.patch)
    } else if (this.mode === 'delete') {
      out = all.filter((r) => this.preds.every((p) => p(r)))
      this.store[this.table] = all.filter((r) => !out.includes(r))
    } else {
      out = all.filter((r) => this.preds.every((p) => p(r)))
      if (this.orders.length) {
        out = [...out].sort((a, b) => {
          for (const o of this.orders) {
            const d = cmp(a[o.col], b[o.col])
            if (d !== 0) return o.asc ? d : -d
          }
          return 0
        })
      }
    }
    const count = out.length
    if (this.to !== null) out = out.slice(this.from, this.to + 1)
    if (this.lim !== null) out = out.slice(0, this.lim)
    const copy = out.map((r) => ({ ...r }))
    if (this.singleMode) {
      if (copy.length === 0) {
        return this.singleMode === 'maybe'
          ? { data: null, error: null, count, status: 200 }
          : { data: null, error: { message: 'No rows (demo)' }, count, status: 406 }
      }
      return { data: copy[0], error: null, count, status: 200 }
    }
    return { data: this.headOnly ? null : copy, error: null, count: this.wantCount ? count : null, status: 200 }
  }

  then<A = Result, B = never>(
    ok?: ((v: Result) => A | PromiseLike<A>) | null,
    fail?: ((e: unknown) => B | PromiseLike<B>) | null
  ): PromiseLike<A | B> {
    let res: Result
    try {
      res = this.run()
    } catch (e) {
      return Promise.reject(e).then(ok, fail)
    }
    return Promise.resolve(res).then(ok, fail)
  }
}

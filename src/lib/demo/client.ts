// Demo stand-in for the Supabase client. Same call shape as the real one for
// what Vigil uses: from(), rpc(), auth, storage and realtime channels.
import { DemoQuery, type Store } from './query'
import { buildDemoStore } from './seed'

const AUTH_OFF = { message: 'Sign-in is turned off in the Vigil demo. / El inicio de sesión está desactivado en la demo.' }

function channelStub() {
  const ch = {
    on: () => ch,
    subscribe: (cb?: (status: string) => void) => {
      cb?.('CLOSED')
      return ch
    },
    unsubscribe: async () => 'ok',
  }
  return ch
}

export function createDemoClient(store: Store) {
  return {
    from: (table: string) => new DemoQuery(store, table),
    rpc: async () => ({ data: null, error: null }),
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
      getSession: async () => ({ data: { session: null }, error: null }),
      signInWithOtp: async () => ({ data: null, error: AUTH_OFF }),
      signInWithPassword: async () => ({ data: { user: null, session: null }, error: AUTH_OFF }),
      verifyOtp: async () => ({ data: { user: null, session: null }, error: AUTH_OFF }),
      exchangeCodeForSession: async () => ({ data: { user: null, session: null }, error: AUTH_OFF }),
      signOut: async () => ({ error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
    storage: {
      from: () => ({
        upload: async (path: string) => ({ data: { path }, error: null }),
        getPublicUrl: () => ({ data: { publicUrl: '' } }),
        createSignedUrl: async () => ({ data: { signedUrl: '' }, error: null }),
        remove: async () => ({ data: [], error: null }),
      }),
    },
    channel: () => channelStub(),
    removeChannel: async () => 'ok',
  }
}

// Browser: one store per page load, so a visitor sees what they add during
// the visit and it is gone on reload. Server: a fresh store per call, so no
// write from one visitor can ever reach another.
let browserStore: Store | null = null
export function createDemoBrowserClient() {
  if (!browserStore) browserStore = buildDemoStore()
  return createDemoClient(browserStore)
}
export function createDemoServerClient() {
  return createDemoClient(buildDemoStore())
}

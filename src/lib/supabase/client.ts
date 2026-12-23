import { createBrowserClient } from '@supabase/ssr'
import { DEMO_MODE } from '@/lib/demo/mode'
import { createDemoBrowserClient } from '@/lib/demo/client'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder-anon-key'

function createRealClient() {
  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}

export function createClient(): ReturnType<typeof createRealClient> {
  // Prompt 93: the demo runs on made-up data built into the app.
  if (DEMO_MODE) return createDemoBrowserClient() as unknown as ReturnType<typeof createRealClient>
  return createRealClient()
}

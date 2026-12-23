import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { DEMO_MODE } from '@/lib/demo/mode'
import { createDemoServerClient } from '@/lib/demo/client'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder-anon-key'

export async function createClient(): Promise<Awaited<ReturnType<typeof createRealClient>>> {
  // Prompt 93: demo reads seeded rows; writes go to a throwaway copy.
  if (DEMO_MODE) return createDemoServerClient() as unknown as Awaited<ReturnType<typeof createRealClient>>
  return createRealClient()
}

async function createRealClient() {
  const cookieStore = await cookies()
  return createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component — cookie writes may fail
          }
        },
      },
    }
  )
}

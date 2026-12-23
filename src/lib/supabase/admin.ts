// ADMIN CLIENT — server-side only, NEVER expose to client
// Uses service role key — bypasses RLS for admin operations
import { createClient } from '@supabase/supabase-js'
import { DEMO_MODE } from '@/lib/demo/mode'
import { createDemoServerClient } from '@/lib/demo/client'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co'

function createRealAdminClient(serviceRoleKey: string) {
  return createClient(supabaseUrl, serviceRoleKey)
}

export function createAdminClient(): ReturnType<typeof createRealAdminClient> {
  if (typeof window !== 'undefined') {
    throw new Error('Admin client cannot be used client-side')
  }

  // Prompt 93: no service key and no real database in the demo.
  if (DEMO_MODE) return createDemoServerClient() as unknown as ReturnType<typeof createRealAdminClient>

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceRoleKey || serviceRoleKey === 'placeholder-service-key') {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY no configurada. Agregue la clave en .env.local (solo servidor).'
    )
  }

  return createRealAdminClient(serviceRoleKey)
}

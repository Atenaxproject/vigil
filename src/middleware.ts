import { NextRequest, NextResponse } from 'next/server'
import type { User } from '@supabase/supabase-js'
import { CRISIS_CONFIG } from '@/config/crisis.config'
import { isAdminUser } from '@/lib/supabase/auth'
import { isSupabaseConfigured } from '@/lib/supabase/env'
import { DEMO_MODE } from '@/lib/demo/mode'
import { updateSession } from '@/lib/supabase/middleware'
import { checkRateLimit } from '@/lib/security/rate-limit'
import { INTAKE_CLOSED_MESSAGE, isIntakeBlocked } from '@/lib/intake'

const AI = CRISIS_CONFIG.aiLimits

const RATE_LIMITS: Record<string, { max: number; windowMs: number }> = {
  '/api/missing-persons/submit': { max: 5, windowMs: 60 * 60 * 1000 },
  '/api/map-markers/submit': { max: 10, windowMs: 60 * 60 * 1000 },
  '/api/map-markers/coverage': { max: 30, windowMs: 60 * 60 * 1000 },
  '/api/missing-persons/search': { max: 60, windowMs: 60 * 60 * 1000 },
  '/api/contact-request': { max: 3, windowMs: 60 * 60 * 1000 },
  '/api/resource-exchange/submit': { max: 5, windowMs: 60 * 60 * 1000 },
  '/api/resource-exchange/contact': { max: 3, windowMs: 60 * 60 * 1000 },
  '/api/resource-exchange/claim': { max: 20, windowMs: 60 * 60 * 1000 },
  '/api/volunteers/submit': { max: 5, windowMs: 60 * 60 * 1000 },
  '/api/volunteers/contact': { max: 3, windowMs: 60 * 60 * 1000 },
  '/api/feedback/submit': { max: 5, windowMs: 60 * 60 * 1000 },
  '/api/removal-request': { max: 3, windowMs: 60 * 60 * 1000 },
  '/api/directory/bad-number': { max: 10, windowMs: 60 * 60 * 1000 },
  '/api/rescuer-presence/submit': { max: 10, windowMs: 60 * 60 * 1000 },
  '/api/rescuer-presence/checkin': { max: 20, windowMs: 60 * 60 * 1000 },
  '/api/missing-persons/notes': { max: 20, windowMs: 60 * 60 * 1000 },
  '/api/missing-persons/claim': { max: 20, windowMs: 60 * 60 * 1000 },
  '/api/events': { max: 10, windowMs: 60 * 60 * 1000 },
  '/api/collection-points/submit': { max: 5, windowMs: 60 * 60 * 1000 },
  '/api/community-wall/submit': { max: 5, windowMs: 60 * 60 * 1000 },
  '/api/community-wall/flag': { max: 20, windowMs: 60 * 60 * 1000 },
  '/api/assistant': { max: AI.assistantPerHour, windowMs: 60 * 60 * 1000 },
  '/api/photo-search': { max: AI.photoSearchPerHour, windowMs: 60 * 60 * 1000 },
  '/api/property-assessments/submit': { max: 5, windowMs: 60 * 60 * 1000 },
  '/api/property-assessments/claim': { max: 20, windowMs: 60 * 60 * 1000 },
  '/api/dtv-metrics': { max: 120, windowMs: 60 * 60 * 1000 },
  '/api/admin/sync-dtv-centers': { max: 5, windowMs: 60 * 60 * 1000 },
  '/api/admin/sync-cav-centers': { max: 5, windowMs: 60 * 60 * 1000 },
  '/api/admin/verify': { max: 10, windowMs: 60 * 60 * 1000 },
  '/api/admin/ai-breaker': { max: 30, windowMs: 60 * 60 * 1000 },
}

const AI_PATHS = new Set(['/api/assistant', '/api/photo-search'])

async function getIpHash(request: NextRequest): Promise<string> {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  const secret = process.env.VIGIL_ADMIN_SECRET ?? 'vigil-dev-secret'
  const data = new TextEncoder().encode(ip + secret)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return hashHex.slice(0, 16)
}

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)')
  // Prompt 93: the demo's made-up records must never be indexed.
  if (DEMO_MODE) response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return response
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Refresh Supabase auth session on every matched request. When Supabase is
  // not configured (placeholder env vars), skip the auth call entirely so we
  // never attempt a request against a placeholder host.
  let response = NextResponse.next({ request })
  let user: User | null = null
  if (isSupabaseConfigured() && !DEMO_MODE) {
    const session = await updateSession(request)
    response = session.response
    user = session.user
  }

  // Protect /admin routes — redirect unauthenticated or non-admin users
  // Exception: /admin/feedback uses VIGIL_ADMIN_SECRET password gate instead
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/feedback')) {
    if (!user || !isAdminUser(user)) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = '/auth/login'
      loginUrl.searchParams.set('next', pathname)
      if (!user) {
        loginUrl.searchParams.set('reason', 'auth_required')
      } else {
        loginUrl.searchParams.set('reason', 'admin_required')
      }
      return NextResponse.redirect(loginUrl)
    }
  }

  // Prompt 92: archived deployments accept no new public records.
  if (isIntakeBlocked(pathname, request.method)) {
    return applySecurityHeaders(
      NextResponse.json({ error: INTAKE_CLOSED_MESSAGE, code: 'intake_closed' }, { status: 410 })
    )
  }

  // API rate limiting (Upstash when configured; in-memory fallback)
  const limit = RATE_LIMITS[pathname]
  if (limit) {
    const ipHash = await getIpHash(request)
    const key = `${ipHash}:${pathname}`
    const result = await checkRateLimit(key, limit.max, limit.windowMs)

    if (!result.allowed) {
      const retryAfter = String(Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000)))
      if (AI_PATHS.has(pathname)) {
        return NextResponse.json(
          {
            unavailable: true,
            degraded: true,
            code: 'rate_limited',
            error:
              'Demasiadas solicitudes. Por favor intente más tarde. / Too many requests. Please try again later.',
          },
          { status: 429, headers: { 'Retry-After': retryAfter } }
        )
      }
      return NextResponse.json(
        {
          error:
            'Demasiadas solicitudes. Por favor intente más tarde. / Too many requests. Please try again later.',
        },
        { status: 429, headers: { 'Retry-After': retryAfter } }
      )
    }
  }

  return applySecurityHeaders(response)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}

// Prompt 92: public intake switch. A closed deployment keeps every existing
// record readable and keeps data-rights paths open (removal, contact, flag,
// feedback, claims). Only paths that create new public records close.
import { CRISIS_CONFIG } from '@/config/crisis.config'
import { DEMO_MODE } from '@/lib/demo/mode'

// Prompt 93: the demo keeps every form open so visitors can try them; nothing
// they submit is stored.
export const INTAKE_OPEN: boolean = DEMO_MODE || CRISIS_CONFIG.intake.open

export const CLOSED_INTAKE_PATHS: ReadonlySet<string> = new Set([
  '/api/missing-persons/submit',
  '/api/missing-persons/notes',
  '/api/map-markers/submit',
  '/api/resource-exchange/submit',
  '/api/volunteers/submit',
  '/api/rescuer-presence/submit',
  '/api/rescuer-presence/checkin',
  '/api/events',
  '/api/collection-points/submit',
  '/api/community-wall/submit',
  '/api/property-assessments/submit',
  '/api/connectivity/submit',
  '/api/servicios',
])

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH'])

export function isIntakeBlocked(pathname: string, method: string, open: boolean = INTAKE_OPEN): boolean {
  if (open) return false
  return WRITE_METHODS.has(method.toUpperCase()) && CLOSED_INTAKE_PATHS.has(pathname)
}

export const INTAKE_CLOSED_MESSAGE =
  'Este sitio es un archivo y ya no recibe registros nuevos. / This site is an archive and no longer accepts new records.'

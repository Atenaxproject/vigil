// Prompt 92: shown in place of forms that create new public records when the
// deployment's intake is closed. Static, no hooks, safe in client and server trees.
import { CRISIS_CONFIG } from '@/config/crisis.config'

export function IntakeClosedNotice() {
  const { intake, legal } = CRISIS_CONFIG
  return (
    <section
      role="status"
      className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-slate-800"
    >
      <p className="font-semibold">Este sitio ya no recibe registros nuevos.</p>
      <p className="mt-1 text-sm text-slate-700">
        Este sitio es ahora un archivo de solo lectura. La búsqueda y los registros existentes
        siguen disponibles. Para corregir o eliminar un registro, escriba a{' '}
        <a className="text-blue-700 underline" href={`mailto:${legal.contactEmail}`}>
          {legal.contactEmail}
        </a>
        .
      </p>
      <p className="mt-2 text-sm text-slate-600" lang="en">
        This site is now a read-only archive and no longer accepts new records. Search and existing
        records remain available.
      </p>
      <p className="mt-3 text-sm">
        {intake.demoUrl ? (
          <a className="font-medium text-blue-700 underline" href={intake.demoUrl}>
            Probar la demostración / Try the demo →
          </a>
        ) : (
          <a
            className="font-medium text-blue-700 underline"
            href={intake.projectUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Conozca el proyecto de código abierto / See the open-source project →
          </a>
        )}
      </p>
    </section>
  )
}

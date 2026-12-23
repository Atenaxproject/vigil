// Prompt 93: always-visible notice that the site runs on made-up data.
import { CRISIS_CONFIG } from '@/config/crisis.config'

export function DemoBanner() {
  return (
    <div
      role="note"
      aria-label="Demo"
      className="sticky top-0 z-[60] w-full border-b border-amber-300 bg-amber-100 px-4 py-2 text-center text-sm text-amber-950"
    >
      <strong className="font-semibold">Demo · datos ficticios.</strong>{' '}
      Todo lo que ve aquí es inventado y nada de lo que envíe se guarda.{' '}
      <span className="whitespace-nowrap">
        <strong className="font-semibold">Demo · made-up data.</strong> Nothing you send is saved.
      </span>{' '}
      <a
        className="underline underline-offset-2"
        href={CRISIS_CONFIG.intake.projectUrl}
      >
        Código abierto / Open source
      </a>
    </div>
  )
}

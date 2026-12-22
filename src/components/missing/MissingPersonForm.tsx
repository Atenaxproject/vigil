'use client'

import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslations } from 'next-intl'
import toast from 'react-hot-toast'
import { Lock } from 'lucide-react'
import { ClaimLinkSuccess } from '@/components/ui/ClaimLinkSuccess'
import { DtvCrossReportBanner } from '@/components/dtv/DtvCrossReportBanner'
import { GeoSelect } from '@/components/missing/GeoSelect'
import { compressImageForUpload } from '@/lib/images/compress-client'
import { queueSubmission } from '@/lib/offline-queue'
import { sanitizeText } from '@/lib/security/validate'
import { INTAKE_OPEN } from '@/lib/intake'
import { IntakeClosedNotice } from '@/components/archive/IntakeClosedNotice'

// Message strings are i18n keys under common.validation, translated at render.
const formSchema = z.object({
  full_name: z.string().min(1, 'required').min(2, 'tooShort').max(200, 'tooLong'),
  age: z.number({ message: 'invalidAge' }).min(0, 'invalidAge').max(150, 'invalidAge').optional(),
  is_minor: z.boolean().optional(),
  gender: z.enum(['male', 'female', 'other', 'unknown']).optional(),
  last_seen_location: z.string().min(1, 'required').min(2, 'tooShort').max(500, 'tooLong'),
  estado: z.string().min(1, 'required').min(2, 'tooShort').max(100, 'tooLong'),
  municipio: z.string().max(100, 'tooLong').optional(),
  parroquia: z.string().max(100, 'tooLong').optional(),
  last_seen_at: z.string().optional(),
  notes: z.string().max(2000, 'tooLong').optional(),
  contact_name: z.string().min(1, 'required').min(2, 'tooShort').max(200, 'tooLong'),
  contact_phone: z.string().max(25, 'tooLong').optional(),
  contact_whatsapp: z.string().max(25, 'tooLong').optional(),
  contact_email: z.string().email('invalidEmail').max(200, 'tooLong').optional().or(z.literal('')),
  consent_given: z.literal(true, { message: 'mustAccept' }),
  data_accuracy_confirmed: z.literal(true, { message: 'mustAccept' }),
})

type FormValues = z.infer<typeof formSchema>

const VALIDATION_KEYS = ['required', 'tooShort', 'tooLong', 'invalidEmail', 'invalidAge', 'mustAccept'] as const
type ValidationKey = (typeof VALIDATION_KEYS)[number]

const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function MissingPersonFormOpen() {
  const t = useTranslations('missing.form')
  const tCommon = useTranslations('common')
  const [submitting, setSubmitting] = useState(false)
  const [claimUrl, setClaimUrl] = useState<string | null>(null)
  const [photoName, setPhotoName] = useState<string | null>(null)
  const photoRef = useRef<HTMLInputElement>(null)

  // Zod messages carry i18n key names (see formSchema); translate them here so
  // an invalid email says "invalid email", not a generic "required".
  const fieldMessage = (message?: string) => {
    const key = VALIDATION_KEYS.includes(message as ValidationKey)
      ? (message as ValidationKey)
      : 'required'
    return key === 'required' ? tCommon('required') : tCommon(`validation.${key}`)
  }

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { estado: '' },
  })

  const estado = watch('estado') ?? ''
  const municipio = watch('municipio') ?? ''
  const parroquia = watch('parroquia') ?? ''

  async function onSubmit(data: FormValues) {
    setSubmitting(true)
    try {
      const rawPhoto = photoRef.current?.files?.[0] ?? null

      // Offline queue is JSON-only — skip photo until reconnect (storage path needs online).
      if (!navigator.onLine) {
        queueSubmission('missing-person', data)
        toast.success(t('queuedOffline'))
        reset()
        setPhotoName(null)
        if (photoRef.current) photoRef.current.value = ''
        return
      }

      let photo: File | null = rawPhoto
      if (photo) {
        if (!ALLOWED_PHOTO_TYPES.includes(photo.type)) {
          toast.error(t('photoInvalidType'))
          return
        }
        if (photo.size > MAX_PHOTO_BYTES) {
          toast.error(t('photoTooLarge'))
          return
        }
        const compressed = await compressImageForUpload(photo)
        photo = compressed.file
      }

      const body = new FormData()
      body.append('payload', JSON.stringify(data))
      if (photo) body.append('photo', photo)

      const res = await fetch('/api/missing-persons/submit', { method: 'POST', body })
      const json = (await res.json()) as { claimUrl?: string }
      if (!res.ok) throw new Error('submit failed')
      if (json.claimUrl) {
        setClaimUrl(json.claimUrl)
        try {
          const token = json.claimUrl.split('/').pop()
          if (token) {
            const { saveClaim } = await import('@/components/claim/MisReportesClient')
            saveClaim({
              kind: 'reporte',
              token,
              label: sanitizeText(data.full_name),
              savedAt: new Date().toISOString(),
            })
          }
        } catch {
          /* ignore storage failures */
        }
      } else {
        toast.success(t('success'))
        reset()
        setPhotoName(null)
        if (photoRef.current) photoRef.current.value = ''
      }
    } catch {
      toast.error(t('error'))
    } finally {
      setSubmitting(false)
    }
  }

  if (claimUrl) {
    return (
      <ClaimLinkSuccess
        claimUrl={claimUrl}
        subtitle={t('success')}
        onDismiss={() => {
          setClaimUrl(null)
          reset()
        }}
      />
    )
  }

  const inputClass =
    'mt-1 w-full min-h-[44px] rounded-input border border-slate-200 bg-vigil-cloud px-3 text-[16px] focus:outline-none focus:ring-2 focus:ring-vigil-blue/20'
  const labelClass = 'block text-[13px] font-medium text-slate-600'

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-xl space-y-4 p-4" noValidate>
      <h1 className="font-display text-[26px] font-semibold text-vigil-ink">{t('title')}</h1>
      <DtvCrossReportBanner />

      <div>
        <label htmlFor="full_name" className={labelClass}>
          {t('name')} *
        </label>
        <input
          id="full_name"
          {...register('full_name')}
          className={inputClass}
          placeholder={t('namePlaceholder')}
          aria-required="true"
          aria-invalid={!!errors.full_name}
          aria-describedby={errors.full_name ? 'full_name-error' : undefined}
        />
        {errors.full_name && (
          <p id="full_name-error" role="alert" className="mt-1 text-[13px] text-status-missing">
            {fieldMessage(errors.full_name.message)}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="age" className={labelClass}>
            {t('age')}
          </label>
          <input
            id="age"
            type="number"
            // Empty input must become undefined, not NaN — NaN fails
            // z.number().optional() and silently blocks submission.
            {...register('age', {
              setValueAs: (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
            })}
            className={inputClass}
            aria-invalid={!!errors.age}
            aria-describedby={errors.age ? 'age-error' : undefined}
          />
          {errors.age && (
            <p id="age-error" role="alert" className="mt-1 text-[13px] text-status-missing">
              {fieldMessage(errors.age.message)}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="gender" className={labelClass}>
            {t('gender')}
          </label>
          <select id="gender" {...register('gender')} className={inputClass}>
            <option value="">—</option>
            <option value="male">{t('genderOptions.male')}</option>
            <option value="female">{t('genderOptions.female')}</option>
            <option value="other">{t('genderOptions.other')}</option>
            <option value="unknown">{t('genderOptions.unknown')}</option>
          </select>
        </div>
      </div>

      {/* Minor flag (76 §6): protects the child's location, does not restrict
          the search. Settable without an age. */}
      <div className="rounded-card border border-slate-200 bg-vigil-cloud p-4">
        <label htmlFor="is_minor" className="flex items-start gap-3">
          <input
            id="is_minor"
            type="checkbox"
            {...register('is_minor')}
            className="mt-1 h-4 w-4 shrink-0"
          />
          <span>
            <span className="text-[16px] font-medium text-vigil-ink">{t('isMinor')}</span>
            <span className="mt-0.5 block text-[13px] text-vigil-muted">{t('isMinorHint')}</span>
          </span>
        </label>
      </div>

      <div>
        <label htmlFor="mp-photo" className={labelClass}>
          {t('photo')}
        </label>
        <input
          id="mp-photo"
          ref={photoRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-1 block w-full text-[16px] text-vigil-muted file:mr-3 file:rounded-input file:border-0 file:bg-vigil-blue file:px-3 file:py-2 file:text-[14px] file:font-medium file:text-white"
          onChange={(e) => {
            const f = e.target.files?.[0]
            setPhotoName(f?.name ?? null)
          }}
          aria-describedby="mp-photo-help"
        />
        <p id="mp-photo-help" className="mt-1 text-[13px] text-vigil-muted">
          {t('photoHelp')} {t('photoPrivacy')}
        </p>
        {photoName && (
          <p className="mt-1 text-[13px] text-slate-600" aria-live="polite">
            {photoName}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="last_seen_location" className={labelClass}>
          {t('lastSeen')} *
        </label>
        <input
          id="last_seen_location"
          {...register('last_seen_location')}
          className={inputClass}
          placeholder={t('lastSeenPlaceholder')}
          aria-required="true"
          aria-invalid={!!errors.last_seen_location}
          aria-describedby={errors.last_seen_location ? 'last_seen_location-error' : undefined}
        />
        {errors.last_seen_location && (
          <p id="last_seen_location-error" role="alert" className="mt-1 text-[13px] text-status-missing">
            {fieldMessage(errors.last_seen_location.message)}
          </p>
        )}
      </div>

      <GeoSelect
        estado={estado}
        municipio={municipio}
        parroquia={parroquia}
        onEstadoChange={(v) => {
          setValue('estado', v, { shouldValidate: true })
          setValue('municipio', '')
          setValue('parroquia', '')
        }}
        onMunicipioChange={(v) => {
          setValue('municipio', v)
          setValue('parroquia', '')
        }}
        onParroquiaChange={(v) => setValue('parroquia', v)}
        estadoError={!!errors.estado}
      />
      {errors.estado && (
        <p role="alert" className="text-[13px] text-status-missing">
          {fieldMessage(errors.estado.message)}
        </p>
      )}

      <div>
        <label htmlFor="last_seen_at" className={labelClass}>
          {t('lastSeenDate')}
        </label>
        <input id="last_seen_at" type="datetime-local" {...register('last_seen_at')} className={inputClass} />
      </div>

      <div>
        <label htmlFor="notes" className={labelClass}>
          {t('notes')}
        </label>
        <textarea id="notes" rows={3} {...register('notes')} className={inputClass} placeholder={t('notesPlaceholder')} />
      </div>

      <div>
        <label htmlFor="contact_name" className={labelClass}>
          {t('contactName')} *
        </label>
        <input
          id="contact_name"
          {...register('contact_name')}
          className={inputClass}
          aria-required="true"
          aria-invalid={!!errors.contact_name}
          aria-describedby={
            errors.contact_name
              ? 'contact_name-error'
              : 'contact-privacy-note'
          }
        />
        {errors.contact_name && (
          <p id="contact_name-error" role="alert" className="mt-1 text-[13px] text-status-missing">
            {fieldMessage(errors.contact_name.message)}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact_phone" className={labelClass}>
            {t('contactPhone')}
          </label>
          <input
            id="contact_phone"
            type="tel"
            {...register('contact_phone')}
            className={inputClass}
            aria-describedby="contact-privacy-note"
          />
        </div>
        <div>
          <label htmlFor="contact_whatsapp" className={labelClass}>
            {t('contactWhatsApp')}
          </label>
          <input
            id="contact_whatsapp"
            type="tel"
            {...register('contact_whatsapp')}
            className={inputClass}
            aria-describedby="contact-privacy-note"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact_email" className={labelClass}>
          {t('contactEmail')}
        </label>
        <input
          id="contact_email"
          type="email"
          {...register('contact_email')}
          className={inputClass}
          aria-invalid={!!errors.contact_email}
          aria-describedby={
            errors.contact_email
              ? 'contact_email-error contact-privacy-note'
              : 'contact_email-help contact-privacy-note'
          }
        />
        {errors.contact_email ? (
          <p id="contact_email-error" role="alert" className="mt-1 text-[13px] text-status-missing">
            {fieldMessage(errors.contact_email.message)}
          </p>
        ) : (
          <p id="contact_email-help" className="mt-1 text-[13px] text-vigil-muted">
            {t('contactEmailHelp')}
          </p>
        )}
      </div>

      <p
        id="contact-privacy-note"
        className="flex items-start gap-2 rounded-input bg-status-unverified-bg p-3 text-[13px] text-amber-800"
      >
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        {t('contactPrivacyNote')}
      </p>

      <label className="flex min-h-[44px] items-start gap-3 text-[16px]">
        <input
          type="checkbox"
          {...register('consent_given')}
          className="mt-0.5 h-5 w-5 shrink-0 accent-[color:var(--vigil-blue)]"
          aria-required="true"
          aria-invalid={!!errors.consent_given}
          aria-describedby={errors.consent_given ? 'consent-error' : undefined}
        />
        {t('consent')} *
      </label>
      {errors.consent_given && (
        <p id="consent-error" role="alert" className="text-[13px] text-status-missing">
          {fieldMessage(errors.consent_given.message)}
        </p>
      )}
      <label className="flex min-h-[44px] items-start gap-3 text-[16px]">
        <input
          type="checkbox"
          {...register('data_accuracy_confirmed')}
          className="mt-0.5 h-5 w-5 shrink-0 accent-[color:var(--vigil-blue)]"
          aria-required="true"
          aria-invalid={!!errors.data_accuracy_confirmed}
          aria-describedby={errors.data_accuracy_confirmed ? 'accuracy-error' : undefined}
        />
        {t('accuracy')} *
      </label>
      {errors.data_accuracy_confirmed && (
        <p id="accuracy-error" role="alert" className="text-[13px] text-status-missing">
          {fieldMessage(errors.data_accuracy_confirmed.message)}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[44px] rounded-input bg-vigil-blue text-[16px] font-medium text-white disabled:opacity-50"
      >
        {submitting ? t('submitting') : t('submit')}
      </button>
    </form>
  )
}

// Prompt 92: archived deployments show a notice instead of this form.
export function MissingPersonForm() {
  if (!INTAKE_OPEN) return (
    <IntakeClosedNotice />
  )
  return <MissingPersonFormOpen />
}

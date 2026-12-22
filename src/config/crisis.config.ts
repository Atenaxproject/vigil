// Picks which deployment this build serves. One codebase, one main branch:
// each Vercel project sets NEXT_PUBLIC_VIGIL_DEPLOYMENT (unset = venezuela,
// so the live Venezuela site builds exactly as before). Prompt 91.
// To add a country, add a deployments/<id>.crisis.ts file and a case below,
// then follow docs/build-process/87-new-zone-rollout-playbook (gates first).

import { VENEZUELA_CRISIS_CONFIG, VENEZUELA_DIASPORA_CONFIG } from './deployments/venezuela.crisis'
import { FLORIDA_CRISIS_CONFIG, FLORIDA_DIASPORA_CONFIG } from './deployments/florida.crisis'
import type { FeedConfig } from '@/types/vigil.types'

export type VigilDeploymentId = 'venezuela' | 'florida'

const DEPLOYMENT_IDS: readonly VigilDeploymentId[] = ['venezuela', 'florida']

export function resolveDeploymentId(raw: string | undefined): VigilDeploymentId {
  const value = (raw ?? '').trim().toLowerCase()
  if (value === '') return 'venezuela'
  if ((DEPLOYMENT_IDS as readonly string[]).includes(value)) return value as VigilDeploymentId
  throw new Error(
    `Unknown NEXT_PUBLIC_VIGIL_DEPLOYMENT "${raw}". Expected one of: ${DEPLOYMENT_IDS.join(', ')}.`
  )
}

export const ACTIVE_DEPLOYMENT_ID: VigilDeploymentId = resolveDeploymentId(
  process.env.NEXT_PUBLIC_VIGIL_DEPLOYMENT
)

type CrisisConfig = typeof VENEZUELA_CRISIS_CONFIG | typeof FLORIDA_CRISIS_CONFIG
type DiasporaConfig = typeof VENEZUELA_DIASPORA_CONFIG | typeof FLORIDA_DIASPORA_CONFIG

export const CRISIS_CONFIG: CrisisConfig =
  ACTIVE_DEPLOYMENT_ID === 'florida' ? FLORIDA_CRISIS_CONFIG : VENEZUELA_CRISIS_CONFIG

/** USA diaspora support layer — Venezuela-only; disabled for Florida. */
export const diasporaSupportConfig: DiasporaConfig =
  ACTIVE_DEPLOYMENT_ID === 'florida' ? FLORIDA_DIASPORA_CONFIG : VENEZUELA_DIASPORA_CONFIG

export type { RegionScope } from '@/types/vigil.types'

/** Resolve a data feed by id. Feed consumers in src/lib/ read URL and cache
 *  values through this — never hardcode external endpoints in lib files. */
export function getDataFeed(id: string): FeedConfig | undefined {
  return CRISIS_CONFIG.dataFeeds.find((f) => f.id === id)
}

export type SupportedLang = (typeof CRISIS_CONFIG.supportedLangs)[number]
export type PartnerLinkType = 'translation' | 'official' | 'ngo' | 'data' | 'sister-platform'

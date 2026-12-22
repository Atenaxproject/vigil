import { describe, expect, it } from 'vitest'
import { resolveDeploymentId } from './crisis.config'

describe('resolveDeploymentId', () => {
  it('defaults to venezuela when unset or empty', () => {
    expect(resolveDeploymentId(undefined)).toBe('venezuela')
    expect(resolveDeploymentId('')).toBe('venezuela')
  })

  it('accepts known deployments', () => {
    expect(resolveDeploymentId('venezuela')).toBe('venezuela')
    expect(resolveDeploymentId('florida')).toBe('florida')
  })

  it('fails the build on an unknown deployment instead of silently serving another country', () => {
    expect(() => resolveDeploymentId('texas')).toThrow()
  })
})

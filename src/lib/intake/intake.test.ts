import { describe, expect, it } from 'vitest'
import { isIntakeBlocked } from './index'

describe('isIntakeBlocked', () => {
  it('never blocks when intake is open', () => {
    expect(isIntakeBlocked('/api/missing-persons/submit', 'POST', true)).toBe(false)
  })

  it('blocks new-record writes when intake is closed', () => {
    expect(isIntakeBlocked('/api/missing-persons/submit', 'POST', false)).toBe(true)
    expect(isIntakeBlocked('/api/events', 'post', false)).toBe(true)
    expect(isIntakeBlocked('/api/servicios', 'POST', false)).toBe(true)
  })

  it('keeps reads and data-rights paths open when intake is closed', () => {
    expect(isIntakeBlocked('/api/events', 'GET', false)).toBe(false)
    expect(isIntakeBlocked('/api/servicios', 'GET', false)).toBe(false)
    expect(isIntakeBlocked('/api/missing-persons/search', 'POST', false)).toBe(false)
    expect(isIntakeBlocked('/api/removal-request', 'POST', false)).toBe(false)
    expect(isIntakeBlocked('/api/contact-request', 'POST', false)).toBe(false)
    expect(isIntakeBlocked('/api/missing-persons/flag', 'POST', false)).toBe(false)
    expect(isIntakeBlocked('/api/feedback/submit', 'POST', false)).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { hasPermission, PERMISSIONS, ROLES } from '../../config/permissions'

describe('monthly report permissions', () => {
  it('does not grant the monthly report wizard to coordinators', () => {
    expect(hasPermission(ROLES.COORDINATOR, PERMISSIONS.MONTHLY_REPORT_CREATE)).toBe(false)
    expect(hasPermission(ROLES.COORDINATOR, PERMISSIONS.EVENTS_CREATE)).toBe(false)
  })

  it('keeps the monthly report wizard available to faculty', () => {
    expect(hasPermission(ROLES.FACULTY, PERMISSIONS.MONTHLY_REPORT_CREATE)).toBe(true)
  })
})

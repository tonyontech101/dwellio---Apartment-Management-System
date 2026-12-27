import { describe, expect, it } from 'vitest';
import {
  authenticateUser,
  DEMO_ACCOUNTS,
  getRoleHomeRoute,
  parseStoredSession,
} from './auth';

describe('static authentication module', () => {
  it('exposes static demo accounts for all 4 authorities', () => {
    const roles = new Set(DEMO_ACCOUNTS.map((a) => a.role));
    expect(roles.has('owner')).toBe(true);
    expect(roles.has('staff')).toBe(true);
    expect(roles.has('tenant')).toBe(true);
    expect(roles.has('admin')).toBe(true);
  });

  it('authenticates owner, staff roles, tenant, and admin with exact credentials (case-insensitive username)', () => {
    const owner = authenticateUser('owner', 'owner123');
    expect(owner?.role).toBe('owner');
    expect(getRoleHomeRoute(owner!.role)).toBe('/owner');

    const ownerUpper = authenticateUser('  OWNER ', 'owner123');
    expect(ownerUpper?.username).toBe('owner');

    const staff = authenticateUser('staff', 'staff123');
    expect(staff?.role).toBe('staff');
    expect(staff?.staffId).toBe('staff-01');
    expect(getRoleHomeRoute(staff!.role)).toBe('/staff-portal');

    const billing = authenticateUser('billing', 'staff123');
    expect(billing?.role).toBe('staff');
    expect(billing?.staffId).toBe('staff-04');

    const caretaker = authenticateUser('caretaker', 'staff123');
    expect(caretaker?.role).toBe('staff');
    expect(caretaker?.staffId).toBe('staff-02');

    const tenant = authenticateUser('tenant', 'tenant123');
    expect(tenant?.role).toBe('tenant');
    expect(tenant?.tenantId).toBe('ten-09');
    expect(getRoleHomeRoute(tenant!.role)).toBe('/tenant');

    const admin = authenticateUser('admin', 'admin123');
    expect(admin?.role).toBe('admin');
    expect(getRoleHomeRoute(admin!.role)).toBe('/admin');
  });

  it('rejects wrong passwords, unknown users, and empty inputs', () => {
    expect(authenticateUser('owner', 'wrong')).toBeNull();
    expect(authenticateUser('owner', 'OWNER123')).toBeNull();
    expect(authenticateUser('unknown', 'owner123')).toBeNull();
    expect(authenticateUser('', '')).toBeNull();
  });

  it('safely parses stored session JSON and rejects malformed sessions', () => {
    const valid = authenticateUser('tenant', 'tenant123')!;
    const parsed = parseStoredSession(JSON.stringify(valid));
    expect(parsed?.username).toBe('tenant');
    expect(parsed?.role).toBe('tenant');
    expect(parsed?.tenantId).toBe('ten-09');

    expect(parseStoredSession(null)).toBeNull();
    expect(parseStoredSession('{bad-json')).toBeNull();
    expect(
      parseStoredSession(JSON.stringify({ username: 'x', role: 'invalid' }))
    ).toBeNull();
  });
});

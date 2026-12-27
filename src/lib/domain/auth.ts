export type AuthRole = 'owner' | 'staff' | 'tenant' | 'admin';

export interface StaticAccount {
  username: string;
  password: string;
  role: AuthRole;
  displayName: string;
  subtitle: string;
  staffId?: string;
  tenantId?: string;
}

export interface AuthSession {
  username: string;
  role: AuthRole;
  displayName: string;
  subtitle: string;
  staffId?: string;
  tenantId?: string;
  signedInAt: string;
}

export const DEMO_ACCOUNTS: StaticAccount[] = [
  {
    username: 'owner',
    password: 'owner123',
    role: 'owner',
    displayName: 'Dwellio Owner',
    subtitle: 'Property Owner · All 3 buildings',
  },
  {
    username: 'staff',
    password: 'staff123',
    role: 'staff',
    displayName: 'Elena Domingo',
    subtitle: 'Property Manager · Full operations',
    staffId: 'staff-01',
  },
  {
    username: 'billing',
    password: 'staff123',
    role: 'staff',
    displayName: 'Grace Tolentino',
    subtitle: 'Billing Clerk · Payments & notices',
    staffId: 'staff-04',
  },
  {
    username: 'caretaker',
    password: 'staff123',
    role: 'staff',
    displayName: 'Ramon Flores',
    subtitle: 'Caretaker · Acacia & Solana',
    staffId: 'staff-02',
  },
  {
    username: 'tenant',
    password: 'tenant123',
    role: 'tenant',
    displayName: 'Marco Villanueva',
    subtitle: 'Resident · Acacia Residences Unit 204',
    tenantId: 'ten-09',
  },
  {
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    displayName: 'Platform Admin',
    subtitle: 'Super Admin · SaaS & Subscriptions',
  },
];

export function getRoleHomeRoute(role: AuthRole): string {
  switch (role) {
    case 'owner':
      return '/owner';
    case 'staff':
      return '/staff-portal';
    case 'tenant':
      return '/tenant';
    case 'admin':
      return '/admin';
  }
}

export function getRoleLabel(role: AuthRole): string {
  switch (role) {
    case 'owner':
      return 'Property Owner';
    case 'staff':
      return 'Staff';
    case 'tenant':
      return 'Tenant';
    case 'admin':
      return 'Super Admin';
  }
}

export function authenticateUser(
  username: string,
  password: string
): AuthSession | null {
  const normalized = username.trim().toLowerCase();
  if (!normalized || !password) return null;

  const account = DEMO_ACCOUNTS.find(
    (item) => item.username === normalized && item.password === password
  );
  if (!account) return null;

  return {
    username: account.username,
    role: account.role,
    displayName: account.displayName,
    subtitle: account.subtitle,
    staffId: account.staffId,
    tenantId: account.tenantId,
    signedInAt: new Date().toISOString(),
  };
}

const VALID_ROLES = new Set<string>(['owner', 'staff', 'tenant', 'admin']);

export function parseStoredSession(raw: string | null): AuthSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      !parsed ||
      typeof parsed.username !== 'string' ||
      typeof parsed.displayName !== 'string' ||
      typeof parsed.role !== 'string' ||
      !VALID_ROLES.has(parsed.role)
    ) {
      return null;
    }
    return {
      username: parsed.username,
      role: parsed.role as AuthRole,
      displayName: parsed.displayName,
      subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : '',
      staffId: typeof parsed.staffId === 'string' ? parsed.staffId : undefined,
      tenantId: typeof parsed.tenantId === 'string' ? parsed.tenantId : undefined,
      signedInAt:
        typeof parsed.signedInAt === 'string'
          ? parsed.signedInAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

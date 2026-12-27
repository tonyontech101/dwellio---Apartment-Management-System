import type {
  StaffPermissions,
  StaffRole,
  SubscriptionPlan,
  SubscriptionPlanId,
} from './types';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free',
    monthlyPrice: 0,
    maxTenants: 3,
    tagline: 'For solo landlords starting to digitalize a small apartment.',
    features: [
      'Up to 3 active tenants',
      'Owner dashboard & occupancy tracking',
      'Manual payment recording & receipts',
      'Tenant concern tracking',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    monthlyPrice: 299,
    maxTenants: 10,
    tagline: 'For growing boarding houses and small residential buildings.',
    features: [
      'Up to 10 active tenants',
      'Monthly batch bill generation',
      'Expense tracking & net profit reports',
      'Rent reminders & overdue alerts',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    monthlyPrice: 699,
    maxTenants: 30,
    tagline: 'For multi-floor apartments with dedicated staff operations.',
    features: [
      'Up to 30 active tenants',
      'Multi-property financial analytics',
      'Staff accounts & role permissions',
      'Full activity logs & JSON backups',
    ],
  },
  {
    id: 'business',
    name: 'Business',
    monthlyPrice: 1499,
    maxTenants: 100,
    tagline: 'For full apartment portfolios requiring scale and oversight.',
    features: [
      'Up to 100 active tenants',
      'Unlimited buildings & staff accounts',
      'Complete financial & audit reporting',
      'Priority support & AI-ready data layer',
    ],
  },
];

export function getPlanById(planId: SubscriptionPlanId): SubscriptionPlan {
  return (
    SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[0]
  );
}

export const ROLE_DEFAULT_PERMISSIONS: Record<StaffRole, StaffPermissions> = {
  'Property Manager': {
    manageProperties: true,
    manageTenants: true,
    recordPayments: true,
    manageExpenses: true,
    resolveConcerns: true,
    sendNotifications: true,
  },
  'Billing Clerk': {
    manageProperties: false,
    manageTenants: true,
    recordPayments: true,
    manageExpenses: true,
    resolveConcerns: false,
    sendNotifications: true,
  },
  Caretaker: {
    manageProperties: false,
    manageTenants: false,
    recordPayments: false,
    manageExpenses: false,
    resolveConcerns: true,
    sendNotifications: true,
  },
  'Maintenance Tech': {
    manageProperties: false,
    manageTenants: false,
    recordPayments: false,
    manageExpenses: true,
    resolveConcerns: true,
    sendNotifications: false,
  },
};

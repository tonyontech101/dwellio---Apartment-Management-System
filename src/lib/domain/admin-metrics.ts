import { getPlanById, SUBSCRIPTION_PLANS } from './plans';
import type { DwellioState, SaaSClient, SubscriptionPlan } from './types';

export interface PlanRevenueBreakdown {
  plan: SubscriptionPlan;
  clientCount: number;
  activeClientCount: number;
  mrr: number;
  activeTenants: number;
  mrrSharePercent: number;
}

export interface ClientCapacityAlert {
  client: SaaSClient;
  plan: SubscriptionPlan;
  usagePercent: number;
  remainingSlots: number;
}

export interface AdminPlatformMetrics {
  clients: SaaSClient[];
  totalClientsCount: number;
  activeClientsCount: number;
  trialClientsCount: number;
  pastDueClientsCount: number;
  suspendedClientsCount: number;
  activeMRR: number;
  atRiskMRR: number;
  projectedARR: number;
  totalPlatformTenants: number;
  totalPlatformUnits: number;
  totalPlatformProperties: number;
  planBreakdown: PlanRevenueBreakdown[];
  capacityAlerts: ClientCapacityAlert[];
}

export function selectAdminMetrics(state: DwellioState): AdminPlatformMetrics {
  const livePropertyCount = state.properties.length;
  const liveUnitCount = state.units.length;
  const liveActiveTenants = state.tenants.filter(
    (t) => t.status === 'active'
  ).length;

  const clients: SaaSClient[] = state.saasClients.map((client) => {
    if (!client.isPrimaryWorkspace) return client;
    return {
      ...client,
      planId: state.subscription.planId,
      renewsAt: state.subscription.renewsAt,
      propertyCount: livePropertyCount,
      unitCount: liveUnitCount,
      activeTenants: liveActiveTenants,
    };
  });

  const activeClientsCount = clients.filter(
    (c) => c.status === 'active'
  ).length;
  const trialClientsCount = clients.filter((c) => c.status === 'trial').length;
  const pastDueClientsCount = clients.filter(
    (c) => c.status === 'past_due'
  ).length;
  const suspendedClientsCount = clients.filter(
    (c) => c.status === 'suspended'
  ).length;

  let activeMRR = 0;
  let atRiskMRR = 0;
  let totalPlatformTenants = 0;
  let totalPlatformUnits = 0;
  let totalPlatformProperties = 0;

  for (const client of clients) {
    const plan = getPlanById(client.planId);
    if (client.status === 'active') {
      activeMRR += plan.monthlyPrice;
    } else if (client.status === 'past_due') {
      atRiskMRR += plan.monthlyPrice;
    }
    totalPlatformTenants += client.activeTenants;
    totalPlatformUnits += client.unitCount;
    totalPlatformProperties += client.propertyCount;
  }

  const projectedARR = activeMRR * 12;

  const planBreakdown: PlanRevenueBreakdown[] = SUBSCRIPTION_PLANS.map(
    (plan) => {
      const planClients = clients.filter((c) => c.planId === plan.id);
      const activePlanClients = planClients.filter(
        (c) => c.status === 'active'
      );
      const mrr = activePlanClients.length * plan.monthlyPrice;
      const activeTenants = planClients.reduce(
        (sum, c) => sum + c.activeTenants,
        0
      );
      const mrrSharePercent = activeMRR > 0 ? (mrr / activeMRR) * 100 : 0;

      return {
        plan,
        clientCount: planClients.length,
        activeClientCount: activePlanClients.length,
        mrr,
        activeTenants,
        mrrSharePercent,
      };
    }
  );

  const capacityAlerts: ClientCapacityAlert[] = clients
    .filter((client) => client.status !== 'suspended')
    .map((client) => {
      const plan = getPlanById(client.planId);
      const usagePercent =
        plan.maxTenants > 0 ? (client.activeTenants / plan.maxTenants) * 100 : 0;
      const remainingSlots = Math.max(0, plan.maxTenants - client.activeTenants);
      return {
        client,
        plan,
        usagePercent,
        remainingSlots,
      };
    })
    .filter((alert) => alert.usagePercent >= 85)
    .sort((a, b) => b.usagePercent - a.usagePercent);

  return {
    clients,
    totalClientsCount: clients.length,
    activeClientsCount,
    trialClientsCount,
    pastDueClientsCount,
    suspendedClientsCount,
    activeMRR,
    atRiskMRR,
    projectedARR,
    totalPlatformTenants,
    totalPlatformUnits,
    totalPlatformProperties,
    planBreakdown,
    capacityAlerts,
  };
}

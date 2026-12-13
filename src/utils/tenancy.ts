import { ManagedFlat, TenantResidenceHistory } from '../types/thikana';

export interface TenantMobilitySummary {
  tenantEmail: string;
  tenantName: string;
  tenantPhone: string;
  tenantNid: string;
  currentFlat: ManagedFlat | null;
  stays: TenantResidenceHistory[];
  pastStays: TenantResidenceHistory[];
  houseChangesCount: number;
  avgStayMonths: number;
  totalMonthsRecorded: number;
  duesIssueCount: number;
  mobilityTier: 'Stable' | 'Moderate' | 'Frequent Mover';
}

export function buildTenantScreeningProfiles(
  history: TenantResidenceHistory[],
  managedFlats: ManagedFlat[]
): TenantMobilitySummary[] {
  const byEmail = new Map<string, TenantResidenceHistory[]>();

  for (const item of history) {
    const key = item.tenantEmail.trim().toLowerCase();
    const list = byEmail.get(key) ?? [];
    list.push(item);
    byEmail.set(key, list);
  }

  // Ensure any newly onboarded tenant in managedFlats also appears in screening even if no prior archive yet
  for (const flat of managedFlats) {
    if (!flat.tenant) continue;
    const key = flat.tenant.email.trim().toLowerCase();
    const existing = byEmail.get(key) ?? [];
    const hasCurrentEntry = existing.some(
      (s) => s.moveOutDate === null && s.flatNumber === flat.flatNumber
    );
    if (!hasCurrentEntry) {
      existing.push({
        id: `live-${flat.id}-${flat.tenant.id}`,
        tenantEmail: flat.tenant.email,
        tenantName: flat.tenant.name,
        tenantPhone: flat.tenant.phone,
        tenantNid: flat.tenant.nidNumber,
        flatNumber: flat.flatNumber,
        buildingName: flat.buildingName,
        area: 'Dhanmondi 9/A',
        ownerName: flat.ownerName,
        moveInDate: flat.tenant.moveInDate,
        moveOutDate: null,
        durationMonths: Math.max(
          1,
          monthsBetween(flat.tenant.moveInDate, new Date().toISOString().slice(0, 10))
        ),
        monthlyRent: flat.recurringRent,
        duesCleared: true,
      });
      byEmail.set(key, existing);
    }
  }

  const summaries: TenantMobilitySummary[] = [];

  for (const [emailKey, rawStays] of byEmail.entries()) {
    const stays = [...rawStays].sort((a, b) => b.moveInDate.localeCompare(a.moveInDate));
    const pastStays = stays.filter((s) => s.moveOutDate !== null);
    const currentFlat =
      managedFlats.find(
        (f) => f.tenant && f.tenant.email.trim().toLowerCase() === emailKey
      ) ?? null;

    const totalMonthsRecorded = stays.reduce((acc, s) => acc + s.durationMonths, 0);
    const avgStayMonths =
      stays.length > 0 ? Math.round((totalMonthsRecorded / stays.length) * 10) / 10 : 0;

    // If a tenant moved out from N houses, that is N house changes (or pastStays.length)
    const houseChangesCount = pastStays.length;
    const duesIssueCount = stays.filter((s) => !s.duesCleared).length;

    const mobilityTier: TenantMobilitySummary['mobilityTier'] =
      houseChangesCount >= 3
        ? 'Frequent Mover'
        : houseChangesCount === 2
        ? 'Moderate'
        : 'Stable';

    const latestRecord = stays[0];
    summaries.push({
      tenantEmail: currentFlat?.tenant?.email ?? latestRecord.tenantEmail,
      tenantName: currentFlat?.tenant?.name ?? latestRecord.tenantName,
      tenantPhone: currentFlat?.tenant?.phone ?? latestRecord.tenantPhone,
      tenantNid: currentFlat?.tenant?.nidNumber ?? latestRecord.tenantNid,
      currentFlat,
      stays,
      pastStays,
      houseChangesCount,
      avgStayMonths,
      totalMonthsRecorded: Math.round(totalMonthsRecorded * 10) / 10,
      duesIssueCount,
      mobilityTier,
    });
  }

  return summaries.sort((a, b) => {
    if (Boolean(a.currentFlat) !== Boolean(b.currentFlat)) {
      return a.currentFlat ? -1 : 1;
    }
    return b.houseChangesCount - a.houseChangesCount;
  });
}

export function monthsBetween(startIso: string, endIso: string): number {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 1;
  const diffMonths = (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth());
  return Math.max(1, diffMonths);
}

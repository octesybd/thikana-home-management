import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  Building2,
  Calendar,
  Copy,
  Download,
  Droplets,
  Filter,
  Flame,
  History,
  PieChart as PieChartIcon,
  RotateCcw,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  AccentPreset,
  AccountType,
  BuildingProfile,
  DensityMode,
  FlatPaymentRow,
  Language,
  ManagedFlat,
  SocietyExpense,
  TenantMonthlyBill,
} from '../types/thikana';
import { YEARLY_SPEND_SERIES } from '../data/mockData';
import { formatBDT, getContrastText } from '../data/localization';
import { monthsBetween } from '../utils/tenancy';

interface DashboardAnalyticsScreenProps {
  lang: Language;
  accent: AccentPreset;
  density: DensityMode;
  accountType: AccountType;
  tenantFlatNumber?: string;
  tenantName?: string;
  tenantMoveInDate?: string;
  managedFlats?: ManagedFlat[];
  tenantBills?: TenantMonthlyBill[];
  flatPayments: FlatPaymentRow[];
  expenses?: SocietyExpense[];
  buildingProfile?: BuildingProfile;
  onToast: (msg: string) => void;
}

const DEFAULT_FROM = '2026-01-01';
const DEFAULT_TO = '2027-12-31';

type ChartSeriesFilter = 'all' | 'rent' | 'service' | 'utilities';
type PieMode = 'mix' | 'status' | 'methods';

interface PieSliceItem {
  id: string;
  label: string;
  value: number;
  color: string;
  meta: string;
}

export function DashboardAnalyticsScreen({
  lang,
  accent,
  density,
  accountType,
  tenantFlatNumber,
  tenantName,
  tenantMoveInDate,
  managedFlats = [],
  tenantBills = [],
  flatPayments,
  expenses = [],
  buildingProfile,
  onToast,
}: DashboardAnalyticsScreenProps) {
  const pad = density === 'compact' ? 'p-4' : 'p-5';
  const btnTextColor = getContrastText(accent.primary);
  const isOwnerView = accountType === 'owner' || accountType === 'admin';

  const [periodMode, setPeriodMode] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedMonth, setSelectedMonth] = useState<string>('All');
  const [selectedFlat, setSelectedFlat] = useState<string>('All');
  const [selectedTenant, setSelectedTenant] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'paid' | 'due'>('all');
  const [dateFrom, setDateFrom] = useState<string>(DEFAULT_FROM);
  const [dateTo, setDateTo] = useState<string>(DEFAULT_TO);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Interactive Chart Controls
  const [graphMode, setGraphMode] = useState<'bar' | 'line'>('bar');
  const [seriesFilter, setSeriesFilter] = useState<ChartSeriesFilter>('all');
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);
  const [pieMode, setPieMode] = useState<PieMode>('mix');
  const [activeSliceId, setActiveSliceId] = useState<string | null>(null);

  const activeTenantManagedFlat = useMemo(() => {
    if (isOwnerView || !tenantFlatNumber) return null;
    return managedFlats.find((f) => f.flatNumber === tenantFlatNumber) ?? null;
  }, [isOwnerView, tenantFlatNumber, managedFlats]);

  const scopedSourceRows = useMemo<FlatPaymentRow[]>(() => {
    if (isOwnerView) return flatPayments;
    if (tenantFlatNumber && tenantBills.length > 0) {
      return tenantBills
        .filter((b) => b.flatNumber === tenantFlatNumber)
        .map((b) => {
          const utils = b.gasBill + (b.electricityBill ?? 0) + (b.waterBill ?? 0);
          return {
            flatNumber: b.flatNumber,
            residentName: tenantName ?? 'Tenant',
            occupancy: 'Tenant',
            month: b.monthLabel.slice(0, 3),
            year: Number(b.monthKey.slice(0, 4)) || 2026,
            datePaid: `${b.monthKey}-05`,
            rentAmount: b.rentAmount,
            serviceCharge: b.serviceCharge,
            utilities: utils,
            amount: b.rentAmount + b.serviceCharge + utils,
            status: b.status === 'paid' ? 'paid' : 'due',
            method: b.paymentMethod,
          };
        });
    }
    return flatPayments.filter((r) => r.flatNumber === (tenantFlatNumber ?? '4B'));
  }, [isOwnerView, flatPayments, tenantFlatNumber, tenantName, tenantBills]);

  const uniqueFlats = useMemo(
    () => ['All', ...Array.from(new Set(flatPayments.map((r) => r.flatNumber)))],
    [flatPayments]
  );

  const uniqueTenants = useMemo(
    () => ['All', ...Array.from(new Set(flatPayments.map((r) => r.residentName)))],
    [flatPayments]
  );

  const uniqueMonths = useMemo(() => {
    const keys = Array.from(new Set(scopedSourceRows.map((r) => `${r.month} ${r.year}`)));
    return ['All', ...keys];
  }, [scopedSourceRows]);

  const resolvedStartDate = useMemo(() => {
    if (!isOwnerView) {
      if (tenantMoveInDate) return tenantMoveInDate;
      return activeTenantManagedFlat?.tenant?.moveInDate ?? '2025-03-01';
    }

    if (selectedTenant !== 'All') {
      const byTenant = managedFlats.find(
        (f) => f.tenant && f.tenant.name.toLowerCase() === selectedTenant.toLowerCase()
      );
      if (byTenant?.tenant?.moveInDate) return byTenant.tenant.moveInDate;
      const rowDates = flatPayments
        .filter((r) => r.residentName.toLowerCase() === selectedTenant.toLowerCase())
        .map((r) => r.datePaid)
        .sort();
      if (rowDates[0]) return rowDates[0];
    }

    if (selectedFlat !== 'All') {
      const byFlat = managedFlats.find((f) => f.flatNumber === selectedFlat);
      if (byFlat?.tenant?.moveInDate) return byFlat.tenant.moveInDate;
      const rowDates = flatPayments
        .filter((r) => r.flatNumber === selectedFlat)
        .map((r) => r.datePaid)
        .sort();
      if (rowDates[0]) return rowDates[0];
    }

    const occupiedStartDates = managedFlats
      .map((f) => f.tenant?.moveInDate)
      .filter((d): d is string => Boolean(d))
      .sort();
    return occupiedStartDates[0] ?? '2024-06-01';
  }, [
    isOwnerView,
    tenantMoveInDate,
    activeTenantManagedFlat,
    managedFlats,
    selectedTenant,
    selectedFlat,
    flatPayments,
  ]);

  const isFromStartActive = dateFrom === resolvedStartDate && dateTo === DEFAULT_TO;

  const applyFromStart = () => {
    setDateFrom(resolvedStartDate);
    setDateTo(DEFAULT_TO);
    setSelectedMonth('All');
    onToast(
      lang === 'bn'
        ? `ভাড়া শুরুর তারিখ থেকে ফিল্টার করা হয়েছে (${resolvedStartDate})`
        : `Filtered from tenancy start (${resolvedStartDate})`
    );
  };

  const applyQuickPreset = (preset: 'this_month' | 'last_6m' | 'full_year' | 'from_start') => {
    if (preset === 'from_start') {
      applyFromStart();
      return;
    }
    if (preset === 'this_month') {
      setDateFrom('2026-12-01');
      setDateTo('2026-12-31');
      setSelectedMonth('All');
      setPeriodMode('monthly');
      onToast('Filtered to December 2026 billing cycle');
      return;
    }
    if (preset === 'last_6m') {
      setDateFrom('2026-07-01');
      setDateTo('2026-12-31');
      setSelectedMonth('All');
      setPeriodMode('monthly');
      onToast('Showing last 6 months (Jul – Dec 2026)');
      return;
    }
    setDateFrom('2026-01-01');
    setDateTo('2026-12-31');
    setSelectedMonth('All');
    setPeriodMode('yearly');
    onToast('Showing Full Year 2026 (Jan – Dec)');
  };

  const filteredRows = useMemo(() => {
    return scopedSourceRows.filter((row) => {
      if (isOwnerView && selectedFlat !== 'All' && row.flatNumber !== selectedFlat) return false;
      if (isOwnerView && selectedTenant !== 'All' && row.residentName !== selectedTenant) return false;
      if (selectedMonth !== 'All' && `${row.month} ${row.year}` !== selectedMonth) return false;
      if (selectedStatus !== 'all' && row.status !== selectedStatus) return false;
      if (dateFrom && row.datePaid < dateFrom) return false;
      if (dateTo && row.datePaid > dateTo) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          row.residentName.toLowerCase().includes(q) ||
          row.flatNumber.toLowerCase().includes(q) ||
          (row.method ?? '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    scopedSourceRows,
    isOwnerView,
    selectedFlat,
    selectedTenant,
    selectedMonth,
    selectedStatus,
    dateFrom,
    dateTo,
    searchQuery,
  ]);

  const rowTotalValue = (r: FlatPaymentRow) => r.amount + (isOwnerView ? r.rentAmount : 0);

  const totalCollected = filteredRows
    .filter((r) => r.status === 'paid')
    .reduce((s, r) => s + rowTotalValue(r), 0);

  const totalPending = filteredRows
    .filter((r) => r.status === 'due')
    .reduce((s, r) => s + rowTotalValue(r), 0);

  const totalRentRoll = filteredRows.reduce((s, r) => s + r.rentAmount, 0);
  const totalService = filteredRows.reduce((s, r) => s + r.serviceCharge, 0);
  const totalUtilities = filteredRows.reduce((s, r) => s + r.utilities, 0);
  const grandTotalVolume = totalCollected + totalPending;
  const collectionPct =
    grandTotalVolume > 0 ? Math.round((totalCollected / grandTotalVolume) * 100) : 100;

  // Build rich interactive time-series merged with live data
  const chartSeries = useMemo(() => {
    const baseSeries =
      periodMode === 'monthly' ? YEARLY_SPEND_SERIES.slice(-6) : YEARLY_SPEND_SERIES;

    // Aggregate filtered rows by short month
    const byMonth = new Map<
      string,
      { rent: number; service: number; utilities: number; count: number }
    >();
    filteredRows.forEach((r) => {
      const prev = byMonth.get(r.month) ?? { rent: 0, service: 0, utilities: 0, count: 0 };
      byMonth.set(r.month, {
        rent: prev.rent + r.rentAmount,
        service: prev.service + r.serviceCharge,
        utilities: prev.utilities + r.utilities,
        count: prev.count + 1,
      });
    });

    const ownerScale =
      isOwnerView && selectedFlat === 'All' && selectedTenant === 'All'
        ? Math.max(1, managedFlats.filter((f) => f.tenant !== null).length || 3)
        : 1;

    const unitRentBaseline = activeTenantManagedFlat?.recurringRent ?? 36000;
    const unitServiceBaseline = activeTenantManagedFlat?.recurringServiceCharge ?? 4500;

    return baseSeries.map((pt) => {
      const live = byMonth.get(pt.month);
      if (live && live.count > 0) {
        return {
          month: pt.month,
          rent: live.rent,
          service: live.service,
          utilities: live.utilities,
          isLive: true,
        };
      }
      return {
        month: pt.month,
        rent: isOwnerView ? pt.rent * ownerScale : unitRentBaseline,
        service: isOwnerView ? pt.service * ownerScale : unitServiceBaseline,
        utilities: isOwnerView ? pt.utilities * ownerScale : pt.utilities,
        isLive: false,
      };
    });
  }, [
    periodMode,
    filteredRows,
    isOwnerView,
    selectedFlat,
    selectedTenant,
    managedFlats,
    activeTenantManagedFlat,
  ]);

  const seriesTotal = (pt: { rent: number; service: number; utilities: number }) => {
    if (seriesFilter === 'rent') return pt.rent;
    if (seriesFilter === 'service') return pt.service;
    if (seriesFilter === 'utilities') return pt.utilities;
    return pt.rent + pt.service + pt.utilities;
  };

  const maxChartVal = Math.max(1, ...chartSeries.map(seriesTotal));

  const inspectedIdx =
    selectedBarIndex !== null && selectedBarIndex < chartSeries.length
      ? selectedBarIndex
      : chartSeries.length - 1;
  const inspectedPoint = chartSeries[inspectedIdx] ?? chartSeries[0];
  const prevPoint = inspectedIdx > 0 ? chartSeries[inspectedIdx - 1] : null;
  const inspectedTotal = inspectedPoint ? seriesTotal(inspectedPoint) : 0;
  const prevTotal = prevPoint ? seriesTotal(prevPoint) : 0;
  const momDeltaPct =
    prevTotal > 0 ? Math.round(((inspectedTotal - prevTotal) / prevTotal) * 100) : 0;

  // Interactive Pie / Donut Chart Data
  const pieSlices = useMemo<PieSliceItem[]>(() => {
    const palette = [
      accent.primary,
      accent.secondary,
      '#3B82F6',
      '#0EA5E9',
      '#8B5CF6',
      '#EC4899',
    ];

    if (pieMode === 'status') {
      const paidCount = filteredRows.filter((r) => r.status === 'paid').length;
      const dueCount = filteredRows.filter((r) => r.status === 'due').length;
      const items: PieSliceItem[] = [
        {
          id: 'paid',
          label: isOwnerView ? 'Settled / Collected' : 'Bills Settled',
          value: totalCollected,
          color: '#16A34A',
          meta: `${paidCount} records`,
        },
        {
          id: 'due',
          label: isOwnerView ? 'Pending Dues' : 'Outstanding Dues',
          value: totalPending,
          color: '#F59E0B',
          meta: `${dueCount} records`,
        },
      ].filter((s) => s.value > 0);
      return items.length > 0
        ? items
        : [{ id: 'none', label: 'No records', value: 1, color: '#64748B', meta: '0 records' }];
    }

    if (pieMode === 'methods') {
      const map = new Map<string, { value: number; count: number }>();
      filteredRows.forEach((r) => {
        const key = r.method ?? (r.status === 'due' ? 'Pending Payment' : 'Other');
        const prev = map.get(key) ?? { value: 0, count: 0 };
        map.set(key, { value: prev.value + rowTotalValue(r), count: prev.count + 1 });
      });
      const colorByMethod: Record<string, string> = {
        bKash: '#E2136E',
        Nagad: '#F97316',
        Rocket: '#8B5CF6',
        Card: '#3B82F6',
        'Bank Receipt': '#10B981',
        'Pending Payment': '#F59E0B',
      };
      const items: PieSliceItem[] = Array.from(map.entries()).map(([k, v], i) => ({
        id: `m-${k}`,
        label: k,
        value: v.value,
        color: colorByMethod[k] ?? palette[i % palette.length],
        meta: `${v.count} tx`,
      }));
      return items.length > 0
        ? items
        : [{ id: 'none', label: 'No transactions', value: 1, color: '#64748B', meta: '0 tx' }];
    }

    // Default: 'mix' (Cost / Revenue Composition)
    if (!isOwnerView && tenantFlatNumber && tenantBills.length > 0) {
      const scopedBills = tenantBills.filter((b) => b.flatNumber === tenantFlatNumber);
      const rentSum = scopedBills.reduce((s, b) => s + b.rentAmount, 0);
      const servSum = scopedBills.reduce((s, b) => s + b.serviceCharge, 0);
      const elecSum = scopedBills.reduce((s, b) => s + (b.electricityBill ?? 0), 0);
      const gasSum = scopedBills.reduce((s, b) => s + b.gasBill, 0);
      const waterSum = scopedBills.reduce((s, b) => s + (b.waterBill ?? 0), 0);
      const items: PieSliceItem[] = [
        { id: 'rent', label: 'House Rent', value: rentSum, color: accent.primary, meta: 'Auto-recurring' },
        { id: 'service', label: 'Service Charge', value: servSum, color: accent.secondary, meta: 'Building upkeep' },
        { id: 'elec', label: 'Electricity (DESCO)', value: elecSum, color: '#3B82F6', meta: 'Monthly meter' },
        { id: 'gas', label: 'Gas (Titas)', value: gasSum, color: '#10B981', meta: 'Fixed pipeline' },
        { id: 'water', label: 'Water (WASA)', value: waterSum, color: '#0EA5E9', meta: 'Monthly meter' },
      ].filter((s) => s.value > 0);
      if (items.length > 0) return items;
    }

    const mixItems: PieSliceItem[] = [
      {
        id: 'rent',
        label: isOwnerView ? 'Rental Income' : 'House Rent',
        value: totalRentRoll,
        color: accent.primary,
        meta: `${filteredRows.filter((r) => r.rentAmount > 0).length} units`,
      },
      {
        id: 'service',
        label: 'Service Pool',
        value: totalService,
        color: accent.secondary,
        meta: 'Lift · Guard · Gen',
      },
      {
        id: 'utilities',
        label: 'Utilities (DESCO/WASA)',
        value: totalUtilities,
        color: '#3B82F6',
        meta: 'Meters & Titas',
      },
    ].filter((s) => s.value > 0);

    return mixItems.length > 0
      ? mixItems
      : [{ id: 'none', label: 'No data', value: 1, color: '#64748B', meta: 'Adjust filters' }];
  }, [
    pieMode,
    filteredRows,
    isOwnerView,
    totalCollected,
    totalPending,
    totalRentRoll,
    totalService,
    totalUtilities,
    tenantFlatNumber,
    tenantBills,
    accent.primary,
    accent.secondary,
  ]);

  const pieTotal = pieSlices.reduce((s, i) => s + i.value, 0);
  const selectedSlice = pieSlices.find((s) => s.id === activeSliceId) ?? null;

  // Compute SVG stroke segments for Donut (circumference = 2 * PI * r, r = 52 => C = 326.7256)
  const donutSegments = useMemo(() => {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;
    return pieSlices.map((slice) => {
      const ratio = pieTotal > 0 ? slice.value / pieTotal : 0;
      const length = ratio * circumference;
      const offset = -cumulative;
      cumulative += length;
      return {
        ...slice,
        ratio,
        pct: Math.round(ratio * 100),
        dashArray: `${Math.max(0, length - 2)} ${circumference}`,
        dashOffset: offset,
      };
    });
  }, [pieSlices, pieTotal]);

  // Owner per-flat comparison metrics
  const flatComparisonRows = useMemo(() => {
    if (!isOwnerView) return [];
    const map = new Map<
      string,
      { flatNumber: string; resident: string; occupancy: string; paid: number; due: number }
    >();
    scopedSourceRows.forEach((r) => {
      const existing = map.get(r.flatNumber) ?? {
        flatNumber: r.flatNumber,
        resident: r.residentName,
        occupancy: r.occupancy,
        paid: 0,
        due: 0,
      };
      const val = rowTotalValue(r);
      if (r.status === 'paid') existing.paid += val;
      else existing.due += val;
      map.set(r.flatNumber, existing);
    });
    return Array.from(map.values()).sort((a, b) => a.flatNumber.localeCompare(b.flatNumber));
  }, [isOwnerView, scopedSourceRows]);

  const maxFlatComparison = Math.max(1, ...flatComparisonRows.map((f) => f.paid + f.due));

  // Owner Society Expenses Category Totals
  const expenseCategories = useMemo(() => {
    if (!isOwnerView || expenses.length === 0) return [];
    const map = new Map<string, number>();
    expenses.forEach((e) => {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
    });
    const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
    return Array.from(map.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        pct: totalExp > 0 ? Math.round((amount / totalExp) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [isOwnerView, expenses]);

  // Tenant utility comparison (latest vs previous bill)
  const tenantUtilityCompare = useMemo(() => {
    if (isOwnerView || !tenantFlatNumber) return null;
    const myBills = tenantBills
      .filter((b) => b.flatNumber === tenantFlatNumber)
      .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
    const latest = myBills[0];
    const previous = myBills[1];
    if (!latest) return null;

    const elecNow = latest.electricityBill ?? 0;
    const elecPrev = previous?.electricityBill ?? elecNow;
    const waterNow = latest.waterBill ?? 0;
    const waterPrev = previous?.waterBill ?? waterNow;
    const gasNow = latest.gasBill;
    const gasPrev = previous?.gasBill ?? gasNow;

    const calcDelta = (cur: number, prev: number) =>
      prev > 0 ? Math.round(((cur - prev) / prev) * 100) : 0;

    return {
      latestLabel: latest.monthLabel,
      previousLabel: previous?.monthLabel ?? 'Baseline',
      items: [
        {
          id: 'elec',
          label: 'Electricity (DESCO)',
          icon: Zap,
          color: '#3B82F6',
          current: elecNow,
          prev: elecPrev,
          delta: calcDelta(elecNow, elecPrev),
        },
        {
          id: 'water',
          label: 'Water (WASA)',
          icon: Droplets,
          color: '#0EA5E9',
          current: waterNow,
          prev: waterPrev,
          delta: calcDelta(waterNow, waterPrev),
        },
        {
          id: 'gas',
          label: 'Gas (Titas)',
          icon: Flame,
          color: '#10B981',
          current: gasNow,
          prev: gasPrev,
          delta: calcDelta(gasNow, gasPrev),
        },
      ],
    };
  }, [isOwnerView, tenantFlatNumber, tenantBills]);

  const exportCsvStatement = () => {
    const header = [
      'Flat',
      'Resident',
      'Occupancy',
      'Month',
      'Year',
      'Date',
      'Rent (BDT)',
      'Service Charge (BDT)',
      'Utilities (BDT)',
      'Total (BDT)',
      'Status',
      'Method',
    ].join(',');

    const lines = filteredRows.map((r) =>
      [
        `"Flat ${r.flatNumber}"`,
        `"${r.residentName.replace(/"/g, '""')}"`,
        r.occupancy,
        r.month,
        r.year,
        r.datePaid,
        r.rentAmount,
        r.serviceCharge,
        r.utilities,
        rowTotalValue(r),
        r.status.toUpperCase(),
        `"${r.method ?? 'Pending'}"`,
      ].join(',')
    );

    const csv = [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `thikana-${isOwnerView ? 'owner' : `flat-${tenantFlatNumber ?? '4B'}`}-ledger.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast(`Exported ${filteredRows.length} records to CSV`);
  };

  const copySummaryText = () => {
    const summary = [
      `Thikana Analytics Summary (${buildingProfile?.name ?? 'Greenview Heights'})`,
      `Scope: ${isOwnerView ? (selectedFlat === 'All' ? 'All Building Units' : `Flat ${selectedFlat}`) : `Flat ${tenantFlatNumber ?? '4B'}`}`,
      `Range: ${dateFrom} to ${dateTo} (${filteredRows.length} records)`,
      `Collected/Settled: ৳${totalCollected.toLocaleString()} | Pending Due: ৳${totalPending.toLocaleString()}`,
      `Service Charges: ৳${totalService.toLocaleString()} | Utilities: ৳${totalUtilities.toLocaleString()}`,
    ].join('\n');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summary).catch(() => {});
    }
    onToast('Copied analytics summary to clipboard');
  };

  const resetFilters = () => {
    setSelectedMonth('All');
    setSelectedFlat('All');
    setSelectedTenant('All');
    setSelectedStatus('all');
    setDateFrom(DEFAULT_FROM);
    setDateTo(DEFAULT_TO);
    setSearchQuery('');
    setSelectedBarIndex(null);
    setActiveSliceId(null);
    onToast('Dashboard filters reset');
  };

  const tenantMonthsCompleted = activeTenantManagedFlat?.tenant
    ? monthsBetween(activeTenantManagedFlat.tenant.moveInDate, new Date().toISOString().slice(0, 10))
    : 0;

  // Smooth SVG Line Path geometry (viewBox 0..600 x 0..170)
  const lineGeometry = useMemo(() => {
    const width = 600;
    const height = 160;
    const padX = 26;
    const padTop = 18;
    const padBottom = 18;
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;
    const count = Math.max(1, chartSeries.length);

    const points = chartSeries.map((pt, i) => {
      const x = count === 1 ? width / 2 : padX + (i / (count - 1)) * plotW;
      const val = seriesTotal(pt);
      const y = padTop + plotH - (val / maxChartVal) * plotH;
      return { x, y, val, month: pt.month, idx: i };
    });

    if (points.length === 0) return { points: [], linePath: '', areaPath: '' };
    if (points.length === 1) {
      return {
        points,
        linePath: `M ${points[0].x} ${points[0].y}`,
        areaPath: `M ${points[0].x} ${height - padBottom} L ${points[0].x} ${points[0].y} L ${points[0].x} ${height - padBottom} Z`,
      };
    }

    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const midX = ((p0.x + p1.x) / 2).toFixed(1);
      d += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    const last = points[points.length - 1];
    const first = points[0];
    const areaPath = `${d} L ${last.x.toFixed(1)} ${height - padBottom} L ${first.x.toFixed(1)} ${height - padBottom} Z`;
    return { points, linePath: d, areaPath };
  }, [chartSeries, maxChartVal, seriesFilter]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      {/* Top Bar: Title + Actions + Monthly/Yearly Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold font-display">
            {isOwnerView
              ? lang === 'bn'
                ? 'মালিক ও ভাড়াটিয়া অ্যানালিটিক্স ড্যাশবোর্ড'
                : 'Owner & Property Analytics Dashboard'
              : lang === 'bn'
              ? 'ব্যক্তিগত খরচ ও বিল ড্যাশবোর্ড'
              : 'Personal Living & Expense Dashboard'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {isOwnerView
              ? 'Interactive charts across flats, tenants, collections, and building expenses'
              : `Interactive expense trends & bill split for Flat ${tenantFlatNumber ?? '4B'}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="grid grid-cols-2 flex-1 sm:flex-initial items-center gap-1 rounded-2xl bg-[var(--bg-surface)] p-1 border border-[var(--border-hairline)]">
            {(
              [
                { id: 'monthly', label: lang === 'bn' ? 'মাসিক (6M)' : 'Monthly (6M)' },
                { id: 'yearly', label: lang === 'bn' ? 'বাৎসরিক (12M)' : 'Yearly (12M)' },
              ] as const
            ).map((mode) => {
              const active = periodMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    setPeriodMode(mode.id);
                    setSelectedBarIndex(null);
                  }}
                  className={`relative min-h-[38px] rounded-xl px-3.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    active ? '' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="analytics-period-pill"
                      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                      className="absolute inset-0 rounded-xl shadow-sm"
                      style={{ backgroundColor: accent.primary }}
                    />
                  )}
                  <span
                    className="relative z-10"
                    style={active ? { color: btnTextColor } : undefined}
                  >
                    {mode.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={exportCsvStatement}
            className="min-h-[42px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-3.5 text-xs font-bold flex items-center gap-1.5 hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap"
          >
            <Download size={14} style={{ color: accent.primary }} />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={copySummaryText}
            aria-label="Copy summary"
            className="min-h-[42px] min-w-[42px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-3 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[var(--bg-elevated)] transition-colors"
            title="Copy summary"
          >
            <Copy size={14} />
          </button>
        </div>
      </div>

      {/* Unified Aligned Filter Card + Quick Presets */}
      <div
        className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3.5`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold" style={{ color: accent.primary }}>
            <Filter size={14} className="shrink-0" />
            <span>
              {isOwnerView
                ? 'Owner Filter (Tenant · Flat · Dates · Status)'
                : 'Statement Filter (Month · Status · Dates)'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyQuickPreset('this_month')}
              className="min-h-[30px] rounded-lg px-2.5 text-[11px] font-bold bg-[var(--bg-elevated)] hover:opacity-85 whitespace-nowrap"
            >
              This Month
            </button>
            <button
              type="button"
              onClick={() => applyQuickPreset('last_6m')}
              className="min-h-[30px] rounded-lg px-2.5 text-[11px] font-bold bg-[var(--bg-elevated)] hover:opacity-85 whitespace-nowrap"
            >
              Last 6M
            </button>
            <button
              type="button"
              onClick={() => applyQuickPreset('full_year')}
              className="min-h-[30px] rounded-lg px-2.5 text-[11px] font-bold bg-[var(--bg-elevated)] hover:opacity-85 whitespace-nowrap"
            >
              Full Year
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[30px] rounded-lg px-2.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw size={11} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Select & Search Row */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            isOwnerView ? 'lg:grid-cols-6' : 'lg:grid-cols-4'
          } gap-2.5 text-xs`}
        >
          <div className="relative sm:col-span-2">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isOwnerView ? 'Search tenant, flat, bKash...' : 'Search flat or payment method...'
              }
              className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] pl-8 pr-3 outline-none border border-[var(--border-hairline)] focus:border-[#10B981]"
            />
          </div>

          {isOwnerView && (
            <>
              <select
                value={selectedTenant}
                onChange={(e) => setSelectedTenant(e.target.value)}
                aria-label="Filter by Tenant Name"
                className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 outline-none border border-[var(--border-hairline)]"
              >
                {uniqueTenants.map((name) => (
                  <option key={name} value={name}>
                    {name === 'All' ? 'All Tenants' : name}
                  </option>
                ))}
              </select>

              <select
                value={selectedFlat}
                onChange={(e) => setSelectedFlat(e.target.value)}
                aria-label="Filter by Flat Number"
                className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 outline-none border border-[var(--border-hairline)]"
              >
                {uniqueFlats.map((f) => (
                  <option key={f} value={f}>
                    {f === 'All' ? 'All Flats' : `Flat ${f}`}
                  </option>
                ))}
              </select>
            </>
          )}

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Filter by Month"
            className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 outline-none border border-[var(--border-hairline)]"
          >
            {uniqueMonths.map((m) => (
              <option key={m} value={m}>
                {m === 'All' ? 'All Months' : m}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as 'all' | 'paid' | 'due')}
            aria-label="Filter by Status"
            className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 outline-none border border-[var(--border-hairline)]"
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid Only</option>
            <option value="due">Due Only</option>
          </select>
        </div>

        {/* Date Range + "From Start" Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs items-end">
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
              From Date
            </span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Date from"
              className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
            />
          </label>

          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
              To Date
            </span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Date to"
              className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
            />
          </label>

          <button
            type="button"
            onClick={applyFromStart}
            className={`col-span-2 min-h-[42px] rounded-xl px-3.5 text-xs font-bold flex items-center justify-center gap-2 border transition-all whitespace-nowrap ${
              isFromStartActive
                ? 'border-transparent shadow-sm'
                : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:opacity-90'
            }`}
            style={
              isFromStartActive
                ? { backgroundColor: accent.primary, color: btnTextColor }
                : undefined
            }
          >
            <History size={14} className="shrink-0" />
            <span>From Start ({resolvedStartDate})</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          whileHover={{ y: -2 }}
          className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} transition-shadow`}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="truncate">{isOwnerView ? 'Collected (Rent + Service)' : 'Settled Bills'}</span>
            <Wallet size={15} className="text-[#16A34A] shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-extrabold tabular-nums text-[#16A34A]">
            {formatBDT(totalCollected, lang)}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
            {collectionPct}% of filtered volume
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} transition-shadow`}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="truncate">Pending Dues</span>
            <TrendingUp size={15} className="text-[#F59E0B] shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-extrabold tabular-nums text-[#F59E0B]">
            {formatBDT(totalPending, lang)}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
            {filteredRows.filter((r) => r.status === 'due').length} open invoices
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} transition-shadow`}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="truncate">Service Charges</span>
            <Users size={15} style={{ color: accent.primary }} className="shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-extrabold tabular-nums">
            {formatBDT(totalService, lang)}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Lift · Security · Gen ATS
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} transition-shadow`}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="truncate">WASA, DESCO & Gas</span>
            <Calendar size={15} className="text-[#3B82F6] shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-extrabold tabular-nums">
            {formatBDT(totalUtilities, lang)}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Metered & fixed utilities
          </div>
        </motion.div>
      </div>

      {/* Interactive Analytics Charts Grid: Stacked Bar / Trend Line + Interactive Pie / Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left (7 cols): Interactive Bar & Trend Area/Line Chart */}
        <div
          className={`lg:col-span-7 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col justify-between space-y-4`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold font-display">
                {periodMode === 'monthly'
                  ? isOwnerView
                    ? '6-Month Revenue & Collection Graph'
                    : '6-Month Rent & Utility Trend'
                  : 'Full Year 2026 Analytical Graph (Jan – Dec)'}
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Tap any month bar or point to inspect itemized BDT breakdown
              </p>
            </div>

            {/* Graph Mode Toggle: Bar vs Trend Line */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
              <button
                type="button"
                onClick={() => setGraphMode('bar')}
                className={`min-h-[34px] rounded-lg px-2.5 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                  graphMode === 'bar'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <BarChart3 size={13} />
                <span>Bar</span>
              </button>
              <button
                type="button"
                onClick={() => setGraphMode('line')}
                className={`min-h-[34px] rounded-lg px-2.5 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                  graphMode === 'line'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Activity size={13} />
                <span>Line</span>
              </button>
            </div>
          </div>

          {/* Series Filter Pills */}
          <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1 text-xs">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'rent', label: 'Rent' },
                { id: 'service', label: 'Service' },
                { id: 'utilities', label: 'Utilities' },
              ] as const
            ).map((ser) => (
              <button
                key={ser.id}
                type="button"
                onClick={() => setSeriesFilter(ser.id)}
                className={`min-h-[32px] rounded-lg px-2 font-bold whitespace-nowrap transition-all ${
                  seriesFilter === ser.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {ser.label}
              </button>
            ))}
          </div>

          {/* Selected Month Live Interactive Readout */}
          {inspectedPoint && (
            <div className="rounded-2xl bg-[var(--bg-elevated)]/85 border border-[var(--border-hairline)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-extrabold flex items-center gap-2">
                  <span>{inspectedPoint.month} 2026</span>
                  <span
                    className={`font-mono-tabular ${
                      momDeltaPct > 0
                        ? 'text-[#F59E0B]'
                        : momDeltaPct < 0
                        ? 'text-[#16A34A]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {momDeltaPct > 0 ? `+${momDeltaPct}%` : `${momDeltaPct}%`} MoM
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] tabular-nums mt-0.5">
                  Rent {formatBDT(inspectedPoint.rent, lang)} · Service{' '}
                  {formatBDT(inspectedPoint.service, lang)} · Utilities{' '}
                  {formatBDT(inspectedPoint.utilities, lang)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {seriesFilter === 'all' ? 'Month Total' : `${seriesFilter.toUpperCase()} Total`}
                </div>
                <div className="text-base font-extrabold tabular-nums" style={{ color: accent.primary }}>
                  {formatBDT(inspectedTotal, lang)}
                </div>
              </div>
            </div>
          )}

          {/* Graph Canvas: Stacked Bars OR Smooth Interactive Line/Area */}
          {graphMode === 'bar' ? (
            <div className="space-y-3">
              <div className="flex items-end justify-between gap-1.5 sm:gap-2.5 h-48 pt-4 px-1">
                {chartSeries.map((pt, idx) => {
                  const total = seriesTotal(pt);
                  const barHeightPct = Math.max(12, Math.round((total / maxChartVal) * 100));
                  const rentShare =
                    seriesFilter === 'all' || seriesFilter === 'rent'
                      ? (pt.rent / Math.max(1, total)) * 100
                      : 0;
                  const servShare =
                    seriesFilter === 'all' || seriesFilter === 'service'
                      ? (pt.service / Math.max(1, total)) * 100
                      : 0;
                  const utilShare =
                    seriesFilter === 'all' || seriesFilter === 'utilities'
                      ? (pt.utilities / Math.max(1, total)) * 100
                      : 0;
                  const isSelected = idx === inspectedIdx;

                  return (
                    <button
                      key={pt.month}
                      type="button"
                      onClick={() => setSelectedBarIndex(idx)}
                      onMouseEnter={() => setSelectedBarIndex(idx)}
                      className="group flex-1 flex flex-col items-center justify-end gap-1.5 h-full focus:outline-none"
                      aria-label={`${pt.month} total ${formatBDT(total, lang)}`}
                    >
                      <span
                        className={`text-[10px] font-mono-tabular transition-colors ${
                          isSelected
                            ? 'font-extrabold text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hidden sm:inline'
                        }`}
                      >
                        ৳{(total / 1000).toFixed(total >= 100000 ? 0 : 1)}k
                      </span>

                      <div className="w-full flex-1 flex items-end justify-center">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${barHeightPct}%` }}
                          transition={{ duration: 0.45, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }}
                          className={`w-full max-w-[30px] rounded-t-xl overflow-hidden flex flex-col justify-end transition-all ${
                            isSelected
                              ? 'ring-2 ring-offset-2 ring-offset-[var(--bg-surface)] scale-[1.06]'
                              : 'opacity-80 group-hover:opacity-100'
                          }`}
                          style={
                            isSelected
                              ? ({ '--tw-ring-color': accent.primary } as React.CSSProperties)
                              : undefined
                          }
                        >
                          {utilShare > 0 && (
                            <div
                              style={{ height: `${utilShare}%`, backgroundColor: '#3B82F6' }}
                              className="w-full min-h-[3px]"
                            />
                          )}
                          {servShare > 0 && (
                            <div
                              style={{ height: `${servShare}%`, backgroundColor: accent.secondary }}
                              className="w-full min-h-[3px]"
                            />
                          )}
                          {rentShare > 0 && (
                            <div
                              style={{ height: `${rentShare}%`, backgroundColor: accent.primary }}
                              className="w-full min-h-[4px]"
                            />
                          )}
                        </motion.div>
                      </div>

                      <span
                        className={`text-[11px] font-bold transition-colors ${
                          isSelected ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                        }`}
                        style={isSelected ? { color: accent.primary } : undefined}
                      >
                        {pt.month}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Stacked Bar Legend */}
              <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-[11px] text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: accent.primary }} />
                  <span>Rent</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: accent.secondary }} />
                  <span>Service Charge</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#3B82F6]" />
                  <span>Utilities</span>
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2 pt-2">
              <div className="relative w-full">
                <svg
                  viewBox="0 0 600 165"
                  className="w-full h-48 overflow-visible"
                  role="img"
                  aria-label="Interactive monthly trend line chart"
                >
                  <defs>
                    <linearGradient id="thikana-area-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={accent.primary} stopOpacity="0.38" />
                      <stop offset="100%" stopColor={accent.primary} stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {/* Subtle Horizontal Gridlines */}
                  {[0.25, 0.5, 0.75, 1].map((g) => {
                    const y = 18 + (160 - 36) * (1 - g);
                    return (
                      <line
                        key={g}
                        x1="20"
                        y1={y}
                        x2="580"
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity="0.09"
                        strokeDasharray="4 4"
                      />
                    );
                  })}

                  {/* Gradient Area Fill */}
                  {lineGeometry.areaPath && (
                    <motion.path
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.4 }}
                      d={lineGeometry.areaPath}
                      fill="url(#thikana-area-grad)"
                    />
                  )}

                  {/* Smooth Curve Path */}
                  {lineGeometry.linePath && (
                    <motion.path
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                      d={lineGeometry.linePath}
                      fill="none"
                      stroke={accent.primary}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Interactive Data Nodes */}
                  {lineGeometry.points.map((pt) => {
                    const active = pt.idx === inspectedIdx;
                    return (
                      <g
                        key={pt.month}
                        className="cursor-pointer"
                        onClick={() => setSelectedBarIndex(pt.idx)}
                        onMouseEnter={() => setSelectedBarIndex(pt.idx)}
                      >
                        {/* Vertical guide on selected */}
                        {active && (
                          <line
                            x1={pt.x}
                            y1={16}
                            x2={pt.x}
                            y2={146}
                            stroke={accent.primary}
                            strokeOpacity="0.35"
                            strokeDasharray="3 3"
                          />
                        )}
                        {/* Large invisible touch hit-target */}
                        <circle cx={pt.x} cy={pt.y} r="18" fill="transparent" />
                        {active && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="10"
                            fill={accent.primary}
                            fillOpacity="0.22"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={active ? 6 : 4}
                          fill={active ? accent.primary : 'var(--bg-surface)'}
                          stroke={accent.primary}
                          strokeWidth="2.5"
                        />
                        <text
                          x={pt.x}
                          y={162}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight={active ? '800' : '600'}
                          fill={active ? accent.primary : 'var(--text-secondary)'}
                        >
                          {pt.month}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Right (5 cols): Interactive SVG Pie / Donut Chart Card */}
        <div
          className={`lg:col-span-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col justify-between space-y-4`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold font-display flex items-center gap-1.5">
                <PieChartIcon size={16} style={{ color: accent.primary }} />
                <span>
                  {isOwnerView ? 'Portfolio Breakdown Pie' : 'Expense Split Pie Chart'}
                </span>
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Tap any slice or item to inspect share & amount
              </p>
            </div>
          </div>

          {/* Pie Chart Mode Switcher */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1 text-xs">
            {(
              [
                { id: 'mix', label: isOwnerView ? 'Revenue Mix' : 'Cost Mix' },
                { id: 'status', label: 'Paid vs Due' },
                { id: 'methods', label: 'Channels' },
              ] as const
            ).map((pm) => (
              <button
                key={pm.id}
                type="button"
                onClick={() => {
                  setPieMode(pm.id);
                  setActiveSliceId(null);
                }}
                className={`min-h-[34px] rounded-lg px-2 font-bold whitespace-nowrap transition-all ${
                  pieMode === pm.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {pm.label}
              </button>
            ))}
          </div>

          {/* Interactive Donut SVG + Center KPI */}
          <div className="flex items-center justify-center py-1">
            <div className="relative h-44 w-44">
              <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90 overflow-visible">
                <circle
                  cx="70"
                  cy="70"
                  r="52"
                  fill="none"
                  stroke="var(--bg-elevated)"
                  strokeWidth="18"
                />
                {donutSegments.map((seg) => {
                  const isActive = activeSliceId === seg.id;
                  const isDimmed = activeSliceId !== null && !isActive;
                  return (
                    <motion.circle
                      key={seg.id}
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isActive ? 23 : 18}
                      strokeLinecap="butt"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: isDimmed ? 0.35 : 1 }}
                      transition={{ duration: 0.25 }}
                      className="cursor-pointer transition-[stroke-width]"
                      onClick={() =>
                        setActiveSliceId((prev) => (prev === seg.id ? null : seg.id))
                      }
                      onMouseEnter={() => setActiveSliceId(seg.id)}
                    />
                  );
                })}
              </svg>

              {/* Center Interactive Readout */}
              <button
                type="button"
                onClick={() => setActiveSliceId(null)}
                className="absolute inset-6 rounded-full flex flex-col items-center justify-center text-center px-2"
                title="Reset slice selection"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] truncate max-w-full">
                  {selectedSlice ? selectedSlice.label : pieMode === 'status' ? 'Collection' : 'Total'}
                </span>
                <span className="text-base font-extrabold tabular-nums mt-0.5">
                  {selectedSlice
                    ? formatBDT(selectedSlice.value, lang)
                    : pieMode === 'status'
                    ? `${collectionPct}%`
                    : formatBDT(pieTotal, lang)}
                </span>
                <span className="text-[11px] font-bold tabular-nums" style={{ color: accent.primary }}>
                  {selectedSlice
                    ? `${Math.round((selectedSlice.value / Math.max(1, pieTotal)) * 100)}% share`
                    : `${pieSlices.length} segments`}
                </span>
              </button>
            </div>
          </div>

          {/* Interactive Legend Rows */}
          <div className="space-y-1.5">
            {donutSegments.map((seg) => {
              const isSelected = activeSliceId === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() =>
                    setActiveSliceId((prev) => (prev === seg.id ? null : seg.id))
                  }
                  className={`w-full min-h-[38px] rounded-xl px-3 py-1.5 text-xs flex items-center justify-between gap-2 transition-all border ${
                    isSelected
                      ? 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] shadow-sm'
                      : 'border-transparent hover:bg-[var(--bg-elevated)]/60'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-3 w-3 rounded-sm shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="font-bold truncate">{seg.label}</span>
                    <span className="text-[11px] text-[var(--text-secondary)] hidden sm:inline truncate">
                      · {seg.meta}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                    <span className="font-extrabold">{formatBDT(seg.value, lang)}</span>
                    <span
                      className="text-[11px] font-bold w-9 text-right"
                      style={{ color: seg.color }}
                    >
                      {seg.pct}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Role-Specific Deep Comparison Row (Owner vs Tenant) */}
      {isOwnerView ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Owner: Interactive Per-Flat Revenue & Dues Comparison */}
          <div
            className={`lg:col-span-7 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3.5`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold font-display flex items-center gap-2">
                  <Building2 size={16} style={{ color: accent.primary }} />
                  <span>Per-Flat Collection Comparison</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Tap any unit to filter the dashboard ledger & pie chart to that flat
                </p>
              </div>
              {selectedFlat !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedFlat('All')}
                  className="text-xs font-bold hover:underline"
                  style={{ color: accent.primary }}
                >
                  Show All Flats
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {flatComparisonRows.map((row) => {
                const total = row.paid + row.due;
                const paidWidth = Math.round((row.paid / maxFlatComparison) * 100);
                const dueWidth = Math.round((row.due / maxFlatComparison) * 100);
                const isFlatSelected = selectedFlat === row.flatNumber;

                return (
                  <button
                    key={row.flatNumber}
                    type="button"
                    onClick={() =>
                      setSelectedFlat((prev) =>
                        prev === row.flatNumber ? 'All' : row.flatNumber
                      )
                    }
                    className={`w-full text-left rounded-2xl p-3 transition-all border ${
                      isFlatSelected
                        ? 'bg-[var(--bg-elevated)] border-[#10B981]'
                        : 'bg-[var(--bg-elevated)]/60 border-transparent hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="font-bold truncate">
                        Flat {row.flatNumber} · {row.resident}
                        <span className="font-normal text-[var(--text-secondary)]">
                          {' '}
                          ({row.occupancy})
                        </span>
                      </div>
                      <div className="font-extrabold tabular-nums shrink-0">
                        {formatBDT(total, lang)}
                      </div>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden flex">
                      {paidWidth > 0 && (
                        <div
                          style={{ width: `${paidWidth}%` }}
                          className="h-full bg-[#16A34A]"
                        />
                      )}
                      {dueWidth > 0 && (
                        <div
                          style={{ width: `${dueWidth}%` }}
                          className="h-full bg-[#F59E0B]"
                        />
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--text-secondary)] tabular-nums">
                      <span>Settled: {formatBDT(row.paid, lang)}</span>
                      <span className={row.due > 0 ? 'text-[#F59E0B] font-bold' : ''}>
                        {row.due > 0 ? `Due: ${formatBDT(row.due, lang)}` : 'Zero Dues'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Owner: Society Operating Expenses Breakdown */}
          <div
            className={`lg:col-span-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3.5`}
          >
            <div>
              <h3 className="text-base font-extrabold font-display">
                Building Overhead & Expenses
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                DESCO common meter, payroll, generator diesel & maintenance
              </p>
            </div>

            {expenseCategories.length === 0 ? (
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No operating expenses recorded this cycle.
              </div>
            ) : (
              <div className="space-y-3">
                {expenseCategories.map((exp) => (
                  <div key={exp.category} className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{exp.category}</span>
                      <span className="font-extrabold tabular-nums">
                        {formatBDT(exp.amount, lang)}{' '}
                        <span className="text-[var(--text-secondary)] font-normal">
                          ({exp.pct}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(8, exp.pct)}%` }}
                        transition={{ duration: 0.5 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: accent.primary }}
                      />
                    </div>
                  </div>
                ))}

                <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">Total Society Overhead</span>
                  <span className="font-extrabold tabular-nums text-[#F59E0B]">
                    {formatBDT(
                      expenses.reduce((s, e) => s + e.amount, 0),
                      lang
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Tenant: Monthly Utility Comparison & MoM Delta */}
          <div
            className={`lg:col-span-7 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3.5`}
          >
            <div>
              <h3 className="text-base font-extrabold font-display">
                Monthly Utility Meter Comparison
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {tenantUtilityCompare
                  ? `Comparing ${tenantUtilityCompare.latestLabel} vs ${tenantUtilityCompare.previousLabel}`
                  : 'Itemized electricity, water & gas meter breakdown'}
              </p>
            </div>

            {tenantUtilityCompare ? (
              <div className="space-y-3">
                {tenantUtilityCompare.items.map((item) => {
                  const Icon = item.icon;
                  const maxPair = Math.max(1, item.current, item.prev);
                  const curW = Math.round((item.current / maxPair) * 100);
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[var(--bg-elevated)]/75 p-3.5 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-bold">
                          <Icon size={15} style={{ color: item.color }} />
                          <span>{item.label}</span>
                        </div>
                        <div className="flex items-center gap-2 tabular-nums">
                          <span className="font-extrabold">
                            {formatBDT(item.current, lang)}
                          </span>
                          <span
                            className={`font-bold ${
                              item.delta > 0
                                ? 'text-[#F59E0B]'
                                : item.delta < 0
                                ? 'text-[#16A34A]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {item.delta > 0 ? `+${item.delta}%` : `${item.delta}%`}
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.max(10, curW)}%`, backgroundColor: item.color }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-[var(--text-secondary)] tabular-nums">
                        <span>Prior cycle: {formatBDT(item.prev, lang)}</span>
                        <span>Current: {formatBDT(item.current, lang)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-6 text-center text-xs text-[var(--text-secondary)]">
                Utility comparisons appear once your flat has finalized meter bills.
              </div>
            )}
          </div>

          {/* Tenant: Lease Milestone & Rent Transparency */}
          <div
            className={`lg:col-span-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3.5`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold font-display flex items-center gap-2">
                <ShieldCheck size={16} style={{ color: accent.primary }} />
                <span>Lease & Rent Transparency</span>
              </h3>
            </div>

            {activeTenantManagedFlat ? (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-[var(--bg-elevated)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">Tenure Completed</div>
                    <div className="text-base font-extrabold tabular-nums mt-0.5">
                      {tenantMonthsCompleted} months
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--bg-elevated)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">Deposit Protected</div>
                    <div className="text-base font-extrabold tabular-nums mt-0.5 text-[#16A34A]">
                      {formatBDT(
                        activeTenantManagedFlat.securityDeposit ??
                          activeTenantManagedFlat.recurringRent * 2,
                        lang
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="font-bold text-[var(--text-secondary)]">
                    Owner Rate Revision Log ({activeTenantManagedFlat.rentHistory.length})
                  </div>
                  {activeTenantManagedFlat.rentHistory.slice(0, 3).map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl bg-[var(--bg-elevated)]/70 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{rev.note}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] font-mono-tabular">
                          Effective {rev.date}
                        </div>
                      </div>
                      <div className="font-extrabold tabular-nums shrink-0">
                        {formatBDT(rev.rentAmount, lang)}/mo
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No active lease contract linked to this tenant account yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filtered Ledger Table */}
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">
            Filtered Records ({filteredRows.length})
          </h3>
          <span className="text-xs text-[var(--text-secondary)] truncate">
            {isOwnerView
              ? selectedFlat === 'All'
                ? 'All Building Units'
                : `Filtered: Flat ${selectedFlat}`
              : `Flat ${tenantFlatNumber ?? '4B'} Only`}
          </span>
        </div>

        {filteredRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
            No records match the selected filters. Try clicking From Start or Reset.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {filteredRows.map((row) => (
              <div
                key={`${row.flatNumber}-${row.month}-${row.year}-${row.datePaid}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-bold truncate">
                    Flat {row.flatNumber} · {row.residentName}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {row.occupancy} · {row.month} {row.year} · {row.datePaid}
                    {row.method ? ` · ${row.method}` : ''}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-extrabold tabular-nums">
                    {formatBDT(rowTotalValue(row), lang)}
                  </div>
                  <div
                    className={`text-xs font-bold ${
                      row.status === 'paid' ? 'text-[#16A34A]' : 'text-[#F59E0B]'
                    }`}
                  >
                    {row.status === 'paid' ? 'Paid' : 'Due'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

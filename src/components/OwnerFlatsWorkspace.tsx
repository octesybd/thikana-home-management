import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  BellRing,
  Building2,
  CalendarPlus,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Download,
  Droplets,
  Filter,
  Flame,
  History,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  UserCog,
  UserPlus,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  AccentPreset,
  BuildingProfile,
  DensityMode,
  Language,
  LeaveNotice,
  ManagedFlat,
  OwnerReview,
  TenantMonthlyBill,
  TenantResidenceHistory,
} from '../types/thikana';
import { formatBDT, getContrastText } from '../data/localization';
import { buildTenantScreeningProfiles } from '../utils/tenancy';
import { ReviewsSection } from './ReviewsSection';

interface OwnerFlatsWorkspaceProps {
  lang: Language;
  accent: AccentPreset;
  density: DensityMode;
  ownerName: string;
  ownerEmail: string;
  buildingProfile: BuildingProfile;
  onUpdateBuildingProfile: (next: BuildingProfile) => void;
  managedFlats: ManagedFlat[];
  tenantBills: TenantMonthlyBill[];
  leaveNotices: LeaveNotice[];
  ownerReviews: OwnerReview[];
  residenceHistory: TenantResidenceHistory[];
  onAddFlatOrTenant: (payload: {
    targetFlatId: string | 'new';
    flatNumber: string;
    sqft: number;
    floor: number;
    tenantName: string;
    tenantEmail: string;
    tenantPhone: string;
    tenantNid: string;
    recurringRent: number;
    recurringServiceCharge: number;
    recurringGasBill: number;
    securityDeposit: number;
    initialElectricity: number;
    initialWater: number;
    leaveNoticeMonths: number;
  }) => void;
  onEditTenantDetails: (
    flatId: string,
    payload: {
      name: string;
      email: string;
      phone: string;
      nidNumber: string;
      moveInDate: string;
      transferToFlatId?: string;
    }
  ) => void;
  onVacateFlat: (flatId: string, reason: string) => void;
  onUpdateRecurringTerms: (
    flatId: string,
    payload: {
      recurringRent: number;
      recurringServiceCharge: number;
      recurringGasBill: number;
      securityDeposit: number;
      leaveNoticeMonths: number;
      note: string;
    }
  ) => void;
  onSetMonthlyUtilities: (
    billId: string,
    electricityBill: number,
    waterBill: number,
    gasBill: number
  ) => void;
  onGenerateNextMonth: () => void;
  onPayTenantBill?: (
    billId: string,
    method: TenantMonthlyBill['paymentMethod'],
    txId: string
  ) => void;
  onRemindTenantBill?: (flatNumber: string, monthLabel: string) => void;
  onUpdateLeaveStatus: (noticeId: string, status: 'approved' | 'completed') => void;
  onSwitchToTenantPreview: (tenantEmail: string) => void;
  onToast: (msg: string) => void;
}

export function OwnerFlatsWorkspace({
  lang,
  accent,
  density,
  ownerName,
  ownerEmail,
  buildingProfile,
  onUpdateBuildingProfile,
  managedFlats,
  tenantBills,
  leaveNotices,
  ownerReviews,
  residenceHistory,
  onAddFlatOrTenant,
  onEditTenantDetails,
  onVacateFlat,
  onUpdateRecurringTerms,
  onSetMonthlyUtilities,
  onGenerateNextMonth,
  onPayTenantBill,
  onRemindTenantBill,
  onUpdateLeaveStatus,
  onSwitchToTenantPreview,
  onToast,
}: OwnerFlatsWorkspaceProps) {
  const pad = density === 'compact' ? 'p-4' : 'p-5';
  const btnTextColor = getContrastText(accent.primary);
  const [remindedBillIds, setRemindedBillIds] = useState<string[]>([]);

  const [subTab, setSubTab] = useState<
    'units' | 'screening' | 'building' | 'utilities' | 'notices' | 'reviews'
  >('units');
  const [unitFilter, setUnitFilter] = useState<'all' | 'occupied' | 'vacant' | 'dues'>('all');
  const [unitDateFrom, setUnitDateFrom] = useState('2020-01-01');
  const [unitDateTo, setUnitDateTo] = useState('2027-12-31');

  // Tenant Screening Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [mobilityFilter, setMobilityFilter] = useState<'all' | 'frequent' | 'stable' | 'dues'>('all');
  const [screenDateFrom, setScreenDateFrom] = useState('2020-01-01');
  const [screenDateTo, setScreenDateTo] = useState('2027-12-31');
  const [expandedTenantEmail, setExpandedTenantEmail] = useState<string | null>(null);

  // Monthly Bills & Utilities Filter State
  const [utilFlatFilter, setUtilFlatFilter] = useState<string>('All');
  const [utilStatusFilter, setUtilStatusFilter] = useState<'all' | 'pending_input' | 'unpaid' | 'paid'>('all');
  const [utilDateFrom, setUtilDateFrom] = useState('2026-01-01');
  const [utilDateTo, setUtilDateTo] = useState('2027-12-31');

  // Leave Notices Filter State
  const [leaveStatusFilter, setLeaveStatusFilter] = useState<'all' | 'pending' | 'approved' | 'completed'>('all');
  const [leaveDateFrom, setLeaveDateFrom] = useState('2024-01-01');
  const [leaveDateTo, setLeaveDateTo] = useState('2028-12-31');

  const earliestOccupiedStart = useMemo(() => {
    const dates = managedFlats
      .map((f) => f.tenant?.moveInDate)
      .filter((d): d is string => Boolean(d))
      .sort();
    return dates[0] ?? '2024-06-01';
  }, [managedFlats]);

  const utilStartForSelection = useMemo(() => {
    if (utilFlatFilter !== 'All') {
      const target = managedFlats.find((f) => f.flatNumber === utilFlatFilter);
      if (target?.tenant?.moveInDate) return target.tenant.moveInDate;
    }
    return earliestOccupiedStart;
  }, [utilFlatFilter, managedFlats, earliestOccupiedStart]);

  const screeningProfiles = useMemo(
    () => buildTenantScreeningProfiles(residenceHistory, managedFlats),
    [residenceHistory, managedFlats]
  );

  const earliestScreeningStart = useMemo(() => {
    const allDates = screeningProfiles
      .flatMap((p) => p.stays.map((s) => s.moveInDate))
      .filter(Boolean)
      .sort();
    return allDates[0] ?? earliestOccupiedStart;
  }, [screeningProfiles, earliestOccupiedStart]);

  const filteredScreening = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return screeningProfiles.filter((profile) => {
      if (mobilityFilter === 'frequent' && profile.houseChangesCount < 2) return false;
      if (mobilityFilter === 'stable' && profile.houseChangesCount >= 2) return false;
      if (mobilityFilter === 'dues' && profile.duesIssueCount === 0) return false;
      const hasDateOverlap = profile.stays.some((stay) => {
        const end = stay.moveOutDate ?? '2099-12-31';
        return (!screenDateFrom || end >= screenDateFrom) && (!screenDateTo || stay.moveInDate <= screenDateTo);
      });
      if (!hasDateOverlap) return false;
      if (!q) return true;
      return (
        profile.tenantName.toLowerCase().includes(q) ||
        profile.tenantEmail.toLowerCase().includes(q) ||
        profile.tenantPhone.toLowerCase().includes(q) ||
        profile.tenantNid.toLowerCase().includes(q) ||
        (profile.currentFlat?.flatNumber.toLowerCase().includes(q) ?? false) ||
        profile.stays.some(
          (s) =>
            s.buildingName.toLowerCase().includes(q) || s.area.toLowerCase().includes(q)
        )
      );
    });
  }, [screeningProfiles, searchQuery, mobilityFilter, screenDateFrom, screenDateTo]);

  // Add Flat / Tenant Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const vacantFlats = useMemo(
    () => managedFlats.filter((f) => f.tenant === null),
    [managedFlats]
  );
  const [targetFlatId, setTargetFlatId] = useState<string>(vacantFlats[0]?.id ?? 'new');
  const [newFlatNum, setNewFlatNum] = useState('6C');
  const [newSqft, setNewSqft] = useState(1650);
  const [newFloor, setNewFloor] = useState(6);
  const [tenName, setTenName] = useState('');
  const [tenEmail, setTenEmail] = useState('');
  const [tenPhone, setTenPhone] = useState('+880 17');
  const [tenNid, setTenNid] = useState('1995269011223');
  const [initRent, setInitRent] = useState(40000);
  const [initService, setInitService] = useState(4500);
  const [initGas, setInitGas] = useState(1080);
  const [initDeposit, setInitDeposit] = useState(80000);
  const [initElec, setInitElec] = useState(2500);
  const [initWater, setInitWater] = useState(850);
  const [initNoticeMonths, setInitNoticeMonths] = useState(2);

  // Live Screening Match while typing email or NID in Add Tenant Modal
  const addModalScreeningMatch = useMemo(() => {
    const emailClean = tenEmail.trim().toLowerCase();
    const nidClean = tenNid.trim();
    if (!emailClean && nidClean.length < 8) return null;
    return (
      screeningProfiles.find(
        (p) =>
          (emailClean && p.tenantEmail.toLowerCase() === emailClean) ||
          (nidClean.length >= 8 && p.tenantNid === nidClean)
      ) ?? null
    );
  }, [tenEmail, tenNid, screeningProfiles]);

  // Edit Tenant Details & Transfer Modal
  const [editingTenantFlat, setEditingTenantFlat] = useState<ManagedFlat | null>(null);
  const [editTenName, setEditTenName] = useState('');
  const [editTenEmail, setEditTenEmail] = useState('');
  const [editTenPhone, setEditTenPhone] = useState('');
  const [editTenNid, setEditTenNid] = useState('');
  const [editTenMoveIn, setEditTenMoveIn] = useState('');
  const [transferFlatId, setTransferFlatId] = useState<string>('');

  // Edit Recurring Rent & Policy Modal
  const [editingFlat, setEditingFlat] = useState<ManagedFlat | null>(null);
  const [editRent, setEditRent] = useState(0);
  const [editService, setEditService] = useState(0);
  const [editGas, setEditGas] = useState(1080);
  const [editDeposit, setEditDeposit] = useState(0);
  const [editNoticeMonths, setEditNoticeMonths] = useState(2);
  const [editNote, setEditNote] = useState('Scheduled annual rent revision');

  // Monthly Utility Meter Modal
  const [editingBill, setEditingBill] = useState<TenantMonthlyBill | null>(null);
  const [elecInput, setElecInput] = useState('');
  const [waterInput, setWaterInput] = useState('');
  const [gasInput, setGasInput] = useState('');

  // Building Edit Modal
  const [showBuildingModal, setShowBuildingModal] = useState(false);
  const [bldgDraft, setBldgDraft] = useState<BuildingProfile>(buildingProfile);

  const pendingUtilityBills = useMemo(
    () => tenantBills.filter((b) => !b.utilitiesFinalized || b.electricityBill === null || b.waterBill === null),
    [tenantBills]
  );

  const pendingLeaveCount = leaveNotices.filter((l) => l.status === 'pending').length;

  const buildingStats = useMemo(() => {
    const occupied = managedFlats.filter((f) => f.tenant !== null);
    const monthlyRentRoll = occupied.reduce((s, f) => s + f.recurringRent, 0);
    const monthlyServiceRoll = occupied.reduce((s, f) => s + f.recurringServiceCharge, 0);
    const totalDepositHeld = occupied.reduce(
      (s, f) => s + (f.securityDeposit ?? f.recurringRent * 2),
      0
    );
    const totalUnpaid = tenantBills
      .filter((b) => b.status === 'unpaid')
      .reduce(
        (s, b) =>
          s +
          b.rentAmount +
          b.serviceCharge +
          b.gasBill +
          (b.electricityBill ?? 0) +
          (b.waterBill ?? 0),
        0
      );
    const paidCount = tenantBills.filter((b) => b.status === 'paid').length;
    const collectionPct =
      tenantBills.length > 0 ? Math.round((paidCount / tenantBills.length) * 100) : 100;
    return {
      occupiedCount: occupied.length,
      vacantCount: managedFlats.length - occupied.length,
      monthlyRentRoll,
      monthlyServiceRoll,
      totalDepositHeld,
      totalUnpaid,
      collectionPct,
    };
  }, [managedFlats, tenantBills]);

  const filteredManagedFlats = useMemo(() => {
    const dateRangeNarrowed = unitDateFrom !== '2020-01-01' || unitDateTo !== '2027-12-31';
    return managedFlats.filter((f) => {
      if (unitFilter === 'occupied' && f.tenant === null) return false;
      if (unitFilter === 'vacant' && f.tenant !== null) return false;
      if (unitFilter === 'dues') {
        const hasDue = tenantBills.some((b) => b.flatId === f.id && b.status === 'unpaid');
        if (!hasDue) return false;
      }
      if (dateRangeNarrowed) {
        if (!f.tenant) return unitFilter === 'vacant';
        if (unitDateFrom && f.tenant.moveInDate < unitDateFrom) return false;
        if (unitDateTo && f.tenant.moveInDate > unitDateTo) return false;
      }
      return true;
    });
  }, [managedFlats, tenantBills, unitFilter, unitDateFrom, unitDateTo]);

  const filteredUtilityBills = useMemo(() => {
    const fromYm = utilDateFrom ? utilDateFrom.slice(0, 7) : '';
    const toYm = utilDateTo ? utilDateTo.slice(0, 7) : '';
    return tenantBills.filter((bill) => {
      if (utilFlatFilter !== 'All' && bill.flatNumber !== utilFlatFilter) return false;
      if (utilStatusFilter === 'pending_input' && bill.utilitiesFinalized) return false;
      if (utilStatusFilter === 'unpaid' && bill.status !== 'unpaid') return false;
      if (utilStatusFilter === 'paid' && bill.status !== 'paid') return false;
      if (fromYm && bill.monthKey < fromYm) return false;
      if (toYm && bill.monthKey > toYm) return false;
      return true;
    });
  }, [tenantBills, utilFlatFilter, utilStatusFilter, utilDateFrom, utilDateTo]);

  const filteredLeaveNotices = useMemo(() => {
    return leaveNotices.filter((n) => {
      if (leaveStatusFilter !== 'all' && n.status !== leaveStatusFilter) return false;
      if (leaveDateFrom && n.intendedMoveOutDate < leaveDateFrom) return false;
      if (leaveDateTo && n.intendedMoveOutDate > leaveDateTo) return false;
      return true;
    });
  }, [leaveNotices, leaveStatusFilter, leaveDateFrom, leaveDateTo]);

  const openAddModal = (prefill?: {
    name?: string;
    email?: string;
    phone?: string;
    nid?: string;
    flatId?: string;
  }) => {
    setTargetFlatId(prefill?.flatId ?? vacantFlats[0]?.id ?? 'new');
    setTenName(prefill?.name ?? '');
    setTenEmail(prefill?.email ?? '');
    setTenPhone(prefill?.phone ?? '+880 17');
    setTenNid(prefill?.nid ?? '1995269011223');
    setInitNoticeMonths(Math.max(2, buildingProfile.defaultLeaveMonths));
    setShowAddModal(true);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenName.trim() || !tenEmail.trim()) return;
    onAddFlatOrTenant({
      targetFlatId,
      flatNumber: newFlatNum.trim().toUpperCase() || '6C',
      sqft: Number(newSqft) || 1500,
      floor: Number(newFloor) || 6,
      tenantName: tenName.trim(),
      tenantEmail: tenEmail.trim().toLowerCase(),
      tenantPhone: tenPhone.trim() || '+880 1700-000000',
      tenantNid: tenNid.trim() || '1990000000000',
      recurringRent: Number(initRent) || 35000,
      recurringServiceCharge: Number(initService) || 4500,
      recurringGasBill: Number(initGas) || 1080,
      securityDeposit: Number(initDeposit) || (Number(initRent) || 35000) * 2,
      initialElectricity: Number(initElec) || 0,
      initialWater: Number(initWater) || 0,
      leaveNoticeMonths: Math.max(2, Number(initNoticeMonths) || 2),
    });
    setShowAddModal(false);
  };

  const openEditTenant = (flat: ManagedFlat) => {
    if (!flat.tenant) return;
    setEditingTenantFlat(flat);
    setEditTenName(flat.tenant.name);
    setEditTenEmail(flat.tenant.email);
    setEditTenPhone(flat.tenant.phone);
    setEditTenNid(flat.tenant.nidNumber);
    setEditTenMoveIn(flat.tenant.moveInDate);
    setTransferFlatId('');
  };

  const handleSaveTenantEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenantFlat) return;
    onEditTenantDetails(editingTenantFlat.id, {
      name: editTenName.trim(),
      email: editTenEmail.trim().toLowerCase(),
      phone: editTenPhone.trim(),
      nidNumber: editTenNid.trim(),
      moveInDate: editTenMoveIn,
      transferToFlatId: transferFlatId || undefined,
    });
    setEditingTenantFlat(null);
  };

  const openEditTerms = (flat: ManagedFlat) => {
    setEditingFlat(flat);
    setEditRent(flat.recurringRent);
    setEditService(flat.recurringServiceCharge);
    setEditGas(flat.recurringGasBill);
    setEditDeposit(flat.securityDeposit ?? flat.recurringRent * 2);
    setEditNoticeMonths(flat.leaveNoticeMonths);
    setEditNote('Updated monthly rent & service charge');
  };

  const handleSaveTerms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFlat) return;
    onUpdateRecurringTerms(editingFlat.id, {
      recurringRent: Number(editRent) || editingFlat.recurringRent,
      recurringServiceCharge: Number(editService) || editingFlat.recurringServiceCharge,
      recurringGasBill: Number(editGas) || editingFlat.recurringGasBill,
      securityDeposit: Number(editDeposit) || (editingFlat.securityDeposit ?? editingFlat.recurringRent * 2),
      leaveNoticeMonths: Math.max(1, Number(editNoticeMonths) || 2),
      note: editNote.trim() || 'Standing charge update',
    });
    setEditingFlat(null);
  };

  const openUtilityModal = (bill: TenantMonthlyBill) => {
    setEditingBill(bill);
    setElecInput(bill.electricityBill !== null ? String(bill.electricityBill) : '');
    setWaterInput(bill.waterBill !== null ? String(bill.waterBill) : '');
    setGasInput(String(bill.gasBill));
  };

  const fillPreviousMonthUtilities = () => {
    if (!editingBill) return;
    const prev = tenantBills.find(
      (b) => b.flatId === editingBill.flatId && b.id !== editingBill.id && b.utilitiesFinalized
    );
    setElecInput(String(prev?.electricityBill ?? 2750));
    setWaterInput(String(prev?.waterBill ?? 850));
    setGasInput(String(prev?.gasBill ?? editingBill.gasBill));
    onToast('Prefilled from previous month — adjust if meter changed');
  };

  const handleSaveUtilities = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBill) return;
    const eAmt = Math.max(0, Number(elecInput) || 0);
    const wAmt = Math.max(0, Number(waterInput) || 0);
    const gAmt = Math.max(0, Number(gasInput) || 0);
    onSetMonthlyUtilities(editingBill.id, eAmt, wAmt, gAmt);
    setEditingBill(null);
  };

  const copyBuildingLedger = () => {
    const lines = managedFlats.map((f) => {
      const tenantLabel = f.tenant ? `${f.tenant.name} (${f.tenant.phone})` : 'VACANT';
      return `Flat ${f.flatNumber} | ${tenantLabel} | Rent: ৳${f.recurringRent} | Service: ৳${f.recurringServiceCharge}`;
    });
    const summary = `${buildingProfile.name} (${buildingProfile.address})\nOccupied: ${buildingStats.occupiedCount}/${managedFlats.length} | Rent Roll: ৳${buildingStats.monthlyRentRoll}\n\n${lines.join('\n')}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summary).catch(() => {});
    }
    onToast('Copied full building rent roll to clipboard');
  };

  const exportBuildingBillsCsv = () => {
    const header = [
      'Flat',
      'Month',
      'Rent (BDT)',
      'Service (BDT)',
      'Gas (BDT)',
      'Electricity (BDT)',
      'Water (BDT)',
      'Total (BDT)',
      'Status',
      'Channel',
    ].join(',');
    const rows = filteredUtilityBills.map((b) => {
      const total =
        b.rentAmount +
        b.serviceCharge +
        b.gasBill +
        (b.electricityBill ?? 0) +
        (b.waterBill ?? 0);
      return [
        `"Flat ${b.flatNumber}"`,
        `"${b.monthLabel}"`,
        b.rentAmount,
        b.serviceCharge,
        b.gasBill,
        b.electricityBill ?? 0,
        b.waterBill ?? 0,
        total,
        b.status.toUpperCase(),
        `"${b.paymentMethod ?? 'Unpaid'}"`,
      ].join(',');
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${buildingProfile.name.toLowerCase().replace(/\s+/g, '-')}-bills.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast(`Exported ${filteredUtilityBills.length} monthly bills to CSV`);
  };

  return (
    <div className="space-y-5">
      {/* Header & Primary Owner Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold font-display">
            {buildingProfile.name} · Owner Suite
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {buildingStats.occupiedCount} occupied · {buildingStats.vacantCount} vacant · Monthly rent roll {formatBDT(buildingStats.monthlyRentRoll, lang)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGenerateNextMonth}
            className="min-h-[42px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-3.5 text-xs font-bold flex items-center gap-1.5 hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap"
          >
            <CalendarPlus size={15} style={{ color: accent.primary }} />
            <span>Generate Next Month</span>
          </button>

          <button
            type="button"
            onClick={() => openAddModal()}
            className="min-h-[42px] rounded-xl px-4 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap"
            style={{ backgroundColor: accent.primary, color: btnTextColor }}
          >
            <UserPlus size={15} />
            <span>Add Tenant</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation Uniform Tile Grid — 100% aligned & crisp on all viewports */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 rounded-2xl bg-[var(--bg-surface)] p-2 border border-[var(--border-hairline)]">
        {(
          [
            { id: 'units', label: `Flats (${managedFlats.length})`, icon: Building2 },
            { id: 'screening', label: 'Tenant Search', icon: Search },
            { id: 'building', label: 'Whole Building', icon: ShieldCheck },
            { id: 'utilities', label: `Monthly Bills (${pendingUtilityBills.length})`, icon: Zap },
            { id: 'notices', label: `Leave (${pendingLeaveCount})`, icon: BellRing },
            { id: 'reviews', label: `Reviews (${ownerReviews.length})`, icon: CheckCircle2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`relative min-h-[44px] rounded-xl px-3 text-xs font-bold flex items-center justify-start sm:justify-center gap-2 whitespace-nowrap transition-colors border ${
                active
                  ? 'border-transparent'
                  : 'bg-[var(--bg-elevated)]/65 border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="owner-workspace-subtab-pill"
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                  className="absolute inset-0 rounded-xl shadow-sm"
                  style={{ backgroundColor: accent.primary }}
                />
              )}
              <span
                className="relative z-10 flex items-center gap-2 min-w-0"
                style={active ? { color: btnTextColor } : undefined}
              >
                <Icon size={14} className="shrink-0" />
                <span className="truncate">{tab.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
      {/* SUBTAB 1: FLATS & TENANTS (FULL EDITING & MANAGEMENT) */}
      {subTab === 'units' && (
        <motion.div
          key="owner-units"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          {/* Live Collection Bar & Quick Unit Filter + Move-In Date Range */}
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">
                Rent Collection Cycle ·{' '}
                <span className="font-bold text-[var(--text-primary)] tabular-nums">
                  {buildingStats.collectionPct}% settled
                </span>
              </span>
              <span className="font-bold tabular-nums text-[#EAB364]">
                Open Dues: {formatBDT(buildingStats.totalUnpaid, lang)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${buildingStats.collectionPct}%` }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full"
                style={{ backgroundColor: accent.primary }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1">
              {(
                [
                  { id: 'all', label: `All (${managedFlats.length})` },
                  { id: 'occupied', label: `Occupied (${buildingStats.occupiedCount})` },
                  { id: 'vacant', label: `Vacant (${buildingStats.vacantCount})` },
                  { id: 'dues', label: 'Due Only' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUnitFilter(f.id)}
                  className={`min-h-[36px] rounded-lg px-2 text-xs font-bold whitespace-nowrap transition-all ${
                    unitFilter === f.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs items-end">
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Move-In From
                </span>
                <input
                  type="date"
                  value={unitDateFrom}
                  onChange={(e) => setUnitDateFrom(e.target.value)}
                  aria-label="Unit move-in from date"
                  className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Move-In To
                </span>
                <input
                  type="date"
                  value={unitDateTo}
                  onChange={(e) => setUnitDateTo(e.target.value)}
                  aria-label="Unit move-in to date"
                  className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setUnitFilter('occupied');
                  setUnitDateFrom(earliestOccupiedStart);
                  setUnitDateTo('2027-12-31');
                  onToast(`Showing occupied flats from earliest move-in (${earliestOccupiedStart})`);
                }}
                className={`min-h-[40px] rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 border whitespace-nowrap transition-all ${
                  unitDateFrom === earliestOccupiedStart && unitDateTo === '2027-12-31'
                    ? 'border-transparent shadow-sm'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                }`}
                style={
                  unitDateFrom === earliestOccupiedStart && unitDateTo === '2027-12-31'
                    ? { backgroundColor: accent.primary, color: btnTextColor }
                    : undefined
                }
              >
                <History size={13} className="shrink-0" />
                <span>From Start</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUnitFilter('all');
                  setUnitDateFrom('2020-01-01');
                  setUnitDateTo('2027-12-31');
                }}
                className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw size={13} className="shrink-0" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredManagedFlats.map((flat, idx) => {
            const latestBill = tenantBills.find((b) => b.flatId === flat.id);
            const unpaidCount = tenantBills.filter(
              (b) => b.flatId === flat.id && b.status === 'unpaid'
            ).length;
            const tenantScreening = flat.tenant
              ? screeningProfiles.find(
                  (s) => s.tenantEmail.toLowerCase() === flat.tenant!.email.toLowerCase()
                )
              : null;

            return (
              <motion.div
                key={flat.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.04 }}
                className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col justify-between space-y-4`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                        <Building2 size={13} style={{ color: accent.primary }} />
                        <span>
                          Floor {flat.floor} · {flat.sqft} sq ft · {flat.leaveNoticeMonths}-mo leave policy
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold font-display mt-0.5">
                        Flat {flat.flatNumber} · {flat.tenant ? flat.tenant.name : 'Vacant Unit'}
                      </h3>
                      {flat.tenant ? (
                        <div className="space-y-0.5 text-xs text-[var(--text-secondary)]">
                          <p className="font-mono-tabular">
                            {flat.tenant.email} · {flat.tenant.phone}
                          </p>
                          <p className="text-[11px]">
                            NID: <span className="font-mono-tabular">{flat.tenant.nidNumber}</span> · Since {flat.tenant.moveInDate}
                            {tenantScreening && (
                              <>
                                {' · '}
                                <span
                                  className={`font-bold ${
                                    tenantScreening.houseChangesCount >= 3
                                      ? 'text-[#EF4444]'
                                      : tenantScreening.houseChangesCount >= 2
                                      ? 'text-[#EAB364]'
                                      : 'text-[#16A34A]'
                                  }`}
                                >
                                  {tenantScreening.houseChangesCount} moves (avg {tenantScreening.avgStayMonths} mo)
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-[#EAB364]">Ready for tenant assignment</p>
                      )}
                    </div>
                    <span
                      className={`text-xs font-bold shrink-0 ${
                        flat.tenant
                          ? unpaidCount > 0
                            ? 'text-[#EAB364]'
                            : 'text-[#16A34A]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {flat.tenant ? (unpaidCount > 0 ? `${unpaidCount} Due` : 'All Settled') : 'Vacant'}
                    </span>
                  </div>

                  {/* Standing Auto-Repeating Rates */}
                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div className="rounded-2xl bg-[var(--bg-elevated)] p-2.5">
                      <div className="text-[11px] text-[var(--text-secondary)]">Rent (Auto)</div>
                      <div className="font-extrabold tabular-nums mt-0.5">
                        {formatBDT(flat.recurringRent, lang)}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-elevated)] p-2.5">
                      <div className="text-[11px] text-[var(--text-secondary)]">Service (Auto)</div>
                      <div className="font-extrabold tabular-nums mt-0.5">
                        {formatBDT(flat.recurringServiceCharge, lang)}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-elevated)] p-2.5">
                      <div className="text-[11px] text-[var(--text-secondary)]">Deposit Held</div>
                      <div className="font-extrabold tabular-nums mt-0.5">
                        {formatBDT(flat.securityDeposit ?? flat.recurringRent * 2, lang)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Full Owner Edit / Action Footer — Symmetrical 2-column grid */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-hairline)]">
                  {flat.tenant && (
                    <button
                      type="button"
                      onClick={() => openEditTenant(flat)}
                      className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-3 text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-85 active:scale-[0.98] transition-all whitespace-nowrap"
                    >
                      <UserCog size={13} />
                      <span>Edit Tenant</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openEditTerms(flat)}
                    className={`min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-3 text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-85 active:scale-[0.98] transition-all whitespace-nowrap ${
                      !flat.tenant ? 'col-span-1' : ''
                    }`}
                  >
                    <Pencil size={13} />
                    <span>Rent & Policy</span>
                  </button>

                  {flat.tenant && latestBill && (
                    <button
                      type="button"
                      onClick={() => openUtilityModal(latestBill)}
                      className="min-h-[40px] rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform whitespace-nowrap"
                      style={{ backgroundColor: accent.primary, color: btnTextColor }}
                    >
                      <Zap size={13} />
                      <span>
                        {latestBill.utilitiesFinalized ? 'Utilities' : 'Enter Elec & Water'}
                      </span>
                    </button>
                  )}

                  {flat.tenant && (
                    <button
                      type="button"
                      onClick={() => onSwitchToTenantPreview(flat.tenant!.email)}
                      className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-3 text-xs font-semibold hover:opacity-85 active:scale-[0.98] transition-all whitespace-nowrap"
                      title="Preview tenant portal"
                    >
                      Tenant Portal
                    </button>
                  )}

                  {!flat.tenant && (
                    <button
                      type="button"
                      onClick={() => openAddModal({ flatId: flat.id })}
                      className="min-h-[40px] rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform whitespace-nowrap"
                      style={{ backgroundColor: accent.primary, color: btnTextColor }}
                    >
                      <Plus size={14} />
                      <span>Assign Tenant</span>
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
          </div>
        </motion.div>
      )}

      {/* SUBTAB 2: TENANT SEARCH & HOUSE-CHANGE HISTORY SCREENING */}
      {subTab === 'screening' && (
        <motion.div
          key="owner-screening"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          <div className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold font-display">
                  Tenant Mobility & Background Screening
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Search any tenant by name, NID, phone, email, or building to inspect house-change frequency and average stay duration.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, NID, phone, email, or area (e.g. Kamran, rafi@email.com, Banani)..."
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] pl-10 pr-4 text-sm outline-none focus:border-[#10B981]"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'frequent', label: '2+ Moves' },
                      { id: 'stable', label: 'Stable' },
                      { id: 'dues', label: 'Due Flags' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setMobilityFilter(f.id)}
                      className={`min-h-[36px] rounded-lg px-3 text-xs font-bold whitespace-nowrap ${
                        mobilityFilter === f.id
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs items-end">
                <label className="space-y-1">
                  <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Stay From
                  </span>
                  <input
                    type="date"
                    value={screenDateFrom}
                    onChange={(e) => setScreenDateFrom(e.target.value)}
                    aria-label="Tenant stay from date"
                    className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Stay To
                  </span>
                  <input
                    type="date"
                    value={screenDateTo}
                    onChange={(e) => setScreenDateTo(e.target.value)}
                    aria-label="Tenant stay to date"
                    className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setScreenDateFrom(earliestScreeningStart);
                    setScreenDateTo('2027-12-31');
                    onToast(`Showing stays from earliest record (${earliestScreeningStart})`);
                  }}
                  className={`min-h-[40px] rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 border whitespace-nowrap transition-all ${
                    screenDateFrom === earliestScreeningStart && screenDateTo === '2027-12-31'
                      ? 'border-transparent shadow-sm'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                  }`}
                  style={
                    screenDateFrom === earliestScreeningStart && screenDateTo === '2027-12-31'
                      ? { backgroundColor: accent.primary, color: btnTextColor }
                      : undefined
                  }
                >
                  <History size={13} className="shrink-0" />
                  <span>From Start</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setMobilityFilter('all');
                    setScreenDateFrom('2020-01-01');
                    setScreenDateTo('2027-12-31');
                  }}
                  className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <RotateCcw size={13} className="shrink-0" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>

          {filteredScreening.length === 0 ? (
            <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 text-center text-xs text-[var(--text-secondary)]">
              No tenant records matched &ldquo;{searchQuery}&rdquo;. Try searching Kamran, Rafiul, Sadia, or an NID number.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredScreening.map((profile) => {
                const isExpanded = expandedTenantEmail === profile.tenantEmail;
                const tierColor =
                  profile.mobilityTier === 'Frequent Mover'
                    ? 'text-[#EF4444]'
                    : profile.mobilityTier === 'Moderate'
                    ? 'text-[#EAB364]'
                    : 'text-[#16A34A]';

                return (
                  <div
                    key={profile.tenantEmail}
                    className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`font-extrabold ${tierColor}`}>
                            {profile.mobilityTier}
                          </span>
                          <span aria-hidden="true" className="text-[var(--text-secondary)]">·</span>
                          <span className="text-[var(--text-secondary)] font-mono-tabular">
                            NID {profile.tenantNid}
                          </span>
                          {profile.currentFlat && (
                            <>
                              <span aria-hidden="true" className="text-[var(--text-secondary)]">·</span>
                              <span className="font-bold" style={{ color: accent.primary }}>
                                Current: Flat {profile.currentFlat.flatNumber}
                              </span>
                            </>
                          )}
                        </div>
                        <h4 className="text-base font-extrabold font-display">
                          {profile.tenantName}
                        </h4>
                        <p className="text-xs font-mono-tabular text-[var(--text-secondary)]">
                          {profile.tenantEmail} · {profile.tenantPhone}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!profile.currentFlat && vacantFlats.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              openAddModal({
                                name: profile.tenantName,
                                email: profile.tenantEmail,
                                phone: profile.tenantPhone,
                                nid: profile.tenantNid,
                                flatId: vacantFlats[0].id,
                              })
                            }
                            className="min-h-[36px] rounded-xl px-3 text-xs font-bold"
                            style={{ backgroundColor: accent.primary, color: btnTextColor }}
                          >
                            Assign to Flat {vacantFlats[0].flatNumber}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTenantEmail(isExpanded ? null : profile.tenantEmail)
                          }
                          className="min-h-[36px] rounded-xl bg-[var(--bg-elevated)] px-3 text-xs font-bold flex items-center gap-1.5"
                        >
                          <History size={13} />
                          <span>{isExpanded ? 'Hide Timeline' : `Stay History (${profile.stays.length})`}</span>
                        </button>
                      </div>
                    </div>

                    {/* Key Mobility Intelligence Metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                      <div className="rounded-2xl bg-[var(--bg-elevated)] p-3">
                        <div className="text-[11px] text-[var(--text-secondary)]">House Changes</div>
                        <div className={`text-base font-extrabold tabular-nums mt-0.5 ${tierColor}`}>
                          {profile.houseChangesCount} {profile.houseChangesCount === 1 ? 'time' : 'times'}
                        </div>
                      </div>
                      <div className="rounded-2xl bg-[var(--bg-elevated)] p-3">
                        <div className="text-[11px] text-[var(--text-secondary)]">Avg Stay / Flat</div>
                        <div className="text-base font-extrabold tabular-nums mt-0.5">
                          {profile.avgStayMonths} months
                        </div>
                      </div>
                      <div className="rounded-2xl bg-[var(--bg-elevated)] p-3">
                        <div className="text-[11px] text-[var(--text-secondary)]">Total Tracked</div>
                        <div className="text-base font-extrabold tabular-nums mt-0.5">
                          {profile.totalMonthsRecorded} months
                        </div>
                      </div>
                      <div className="rounded-2xl bg-[var(--bg-elevated)] p-3">
                        <div className="text-[11px] text-[var(--text-secondary)]">Payment Clearance</div>
                        <div
                          className={`text-sm font-extrabold mt-0.5 ${
                            profile.duesIssueCount > 0 ? 'text-[#EF4444]' : 'text-[#16A34A]'
                          }`}
                        >
                          {profile.duesIssueCount > 0
                            ? `${profile.duesIssueCount} Unpaid Exit`
                            : '100% Cleared'}
                        </div>
                      </div>
                    </div>

                    {/* Expandable Previous & Current Residences Timeline */}
                    {isExpanded && (
                      <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
                        {profile.stays.map((stay) => (
                          <div
                            key={stay.id}
                            className="rounded-2xl bg-[var(--bg-elevated)]/70 p-3.5 text-xs flex flex-wrap items-start justify-between gap-2"
                          >
                            <div className="space-y-1">
                              <div className="font-bold text-sm">
                                Flat {stay.flatNumber} · {stay.buildingName} ({stay.area})
                              </div>
                              <div className="text-[var(--text-secondary)]">
                                Owner: {stay.ownerName} · Stayed{' '}
                                <strong className="text-[var(--text-primary)] tabular-nums">
                                  {stay.durationMonths} months
                                </strong>{' '}
                                ({stay.moveInDate} → {stay.moveOutDate ?? 'Present'})
                              </div>
                              {stay.leaveReason && (
                                <div className="text-[11px] text-[var(--text-secondary)]">
                                  Exit Note: {stay.leaveReason}
                                </div>
                              )}
                            </div>
                            <div className="text-right">
                              <div className="font-bold tabular-nums">
                                {formatBDT(stay.monthlyRent, lang)} / mo
                              </div>
                              <div
                                className={`text-[11px] font-bold mt-0.5 ${
                                  stay.duesCleared ? 'text-[#16A34A]' : 'text-[#EF4444]'
                                }`}
                              >
                                {stay.duesCleared ? 'Dues Cleared' : 'Left with Unpaid Due'}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      {/* SUBTAB 3: WHOLE BUILDING INFORMATION & PORTFOLIO */}
      {subTab === 'building' && (
        <motion.div
          key="owner-building"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          <div className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-4`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: accent.primary }}>
                  Whole Building Portfolio
                </p>
                <h3 className="text-xl font-extrabold font-display mt-0.5">
                  {buildingProfile.name}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {buildingProfile.address}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyBuildingLedger}
                  className="min-h-[38px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-xs font-bold flex items-center gap-1.5 hover:opacity-85 whitespace-nowrap"
                >
                  <ClipboardCopy size={14} />
                  <span>Copy Rent Roll</span>
                </button>
                <button
                  type="button"
                  onClick={exportBuildingBillsCsv}
                  className="min-h-[38px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-xs font-bold flex items-center gap-1.5 hover:opacity-85 whitespace-nowrap"
                >
                  <Download size={14} />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBldgDraft(buildingProfile);
                    setShowBuildingModal(true);
                  }}
                  className="min-h-[38px] rounded-xl px-3.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  style={{ backgroundColor: accent.primary, color: btnTextColor }}
                >
                  <Pencil size={14} />
                  <span>Edit Building Info</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5">
                <div className="text-[var(--text-secondary)]">Monthly Rent Roll</div>
                <div className="text-lg font-extrabold tabular-nums mt-0.5 text-[#10B981]">
                  {formatBDT(buildingStats.monthlyRentRoll, lang)}
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5">
                <div className="text-[var(--text-secondary)]">Service Charge Pool</div>
                <div className="text-lg font-extrabold tabular-nums mt-0.5">
                  {formatBDT(buildingStats.monthlyServiceRoll, lang)}
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5">
                <div className="text-[var(--text-secondary)]">Security Deposits Held</div>
                <div className="text-lg font-extrabold tabular-nums mt-0.5">
                  {formatBDT(buildingStats.totalDepositHeld, lang)}
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5">
                <div className="text-[var(--text-secondary)]">Building Open Dues</div>
                <div className="text-lg font-extrabold tabular-nums mt-0.5 text-[#EAB364]">
                  {formatBDT(buildingStats.totalUnpaid, lang)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-4 space-y-2.5">
                <div className="font-bold text-sm">Infrastructure & Capacity</div>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-[var(--text-secondary)] shrink-0">Floors & Units</span>
                  <span className="font-semibold tabular-nums text-right">
                    {buildingProfile.totalFloors} Floors · {buildingProfile.totalUnits} Units ({managedFlats.length} Managed)
                  </span>
                </div>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-[var(--text-secondary)] shrink-0">Power Backup</span>
                  <span className="font-semibold text-right">{buildingProfile.generatorSpec}</span>
                </div>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-[var(--text-secondary)] shrink-0">Water Supply</span>
                  <span className="font-semibold text-right">{buildingProfile.waterSource}</span>
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--bg-elevated)] p-4 space-y-2.5">
                <div className="font-bold text-sm">Building Operations & Policy</div>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-[var(--text-secondary)] shrink-0">Primary Owner</span>
                  <span className="font-semibold text-right">{ownerName}</span>
                </div>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-[var(--text-secondary)] shrink-0">Chief Caretaker</span>
                  <span className="font-semibold flex items-center justify-end gap-1.5 text-right">
                    <Phone size={12} style={{ color: accent.primary }} className="shrink-0" />
                    <span>{buildingProfile.caretakerName} ({buildingProfile.caretakerPhone})</span>
                  </span>
                </div>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-[var(--text-secondary)] shrink-0">Default Leave Policy</span>
                  <span className="font-bold text-[#EAB364] text-right">
                    Min {buildingProfile.defaultLeaveMonths} Months Notice
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* All Units Summary Table */}
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] text-sm font-bold">
              All Flats Roster ({buildingProfile.name})
            </div>
            <div className="divide-y divide-[var(--border-hairline)] text-xs">
              {managedFlats.map((f) => (
                <div key={f.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-extrabold">Flat {f.flatNumber}</span>
                    <span className="text-[var(--text-secondary)]">
                      {' '}· Floor {f.floor} · {f.sqft} sq ft ·{' '}
                      {f.tenant ? f.tenant.name : 'Vacant'}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="font-bold">{formatBDT(f.recurringRent, lang)}/mo</span>
                    <span className="text-[var(--text-secondary)]">
                      {f.leaveNoticeMonths}m notice
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* SUBTAB 4: MONTHLY UTILITIES (ELECTRICITY & WATER MANUAL ENTRY) */}
      {subTab === 'utilities' && (
        <motion.div
          key="owner-utilities"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Rent and service charges repeat automatically every month. Filter bills by flat, status, or date range (including <strong className="text-[var(--text-primary)]">From Start</strong>), and enter monthly Electricity & Water charges.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <select
                value={utilFlatFilter}
                onChange={(e) => setUtilFlatFilter(e.target.value)}
                aria-label="Filter bills by flat"
                className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-3 outline-none border border-[var(--border-hairline)]"
              >
                <option value="All">All Flats ({managedFlats.length})</option>
                {managedFlats.map((f) => (
                  <option key={f.id} value={f.flatNumber}>
                    Flat {f.flatNumber} {f.tenant ? `· ${f.tenant.name}` : '· Vacant'}
                  </option>
                ))}
              </select>

              <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                {(
                  [
                    { id: 'all', label: `All (${tenantBills.length})` },
                    { id: 'pending_input', label: `Needs Input (${pendingUtilityBills.length})` },
                    { id: 'unpaid', label: 'Unpaid' },
                    { id: 'paid', label: 'Paid' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setUtilStatusFilter(st.id)}
                    className={`min-h-[34px] rounded-lg px-2 text-xs font-bold whitespace-nowrap truncate ${
                      utilStatusFilter === st.id
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs items-end">
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  From Date
                </span>
                <input
                  type="date"
                  value={utilDateFrom}
                  onChange={(e) => setUtilDateFrom(e.target.value)}
                  aria-label="Monthly bills from date"
                  className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  To Date
                </span>
                <input
                  type="date"
                  value={utilDateTo}
                  onChange={(e) => setUtilDateTo(e.target.value)}
                  aria-label="Monthly bills to date"
                  className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setUtilDateFrom(utilStartForSelection);
                  setUtilDateTo('2027-12-31');
                  onToast(
                    utilFlatFilter === 'All'
                      ? `Showing bills from earliest tenant start (${utilStartForSelection})`
                      : `Showing Flat ${utilFlatFilter} bills from lease start (${utilStartForSelection})`
                  );
                }}
                className={`min-h-[40px] rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 border whitespace-nowrap transition-all ${
                  utilDateFrom === utilStartForSelection && utilDateTo === '2027-12-31'
                    ? 'border-transparent shadow-sm'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                }`}
                style={
                  utilDateFrom === utilStartForSelection && utilDateTo === '2027-12-31'
                    ? { backgroundColor: accent.primary, color: btnTextColor }
                    : undefined
                }
              >
                <History size={13} className="shrink-0" />
                <span>From Start</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUtilFlatFilter('All');
                  setUtilStatusFilter('all');
                  setUtilDateFrom('2026-01-01');
                  setUtilDateTo('2027-12-31');
                }}
                className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw size={13} className="shrink-0" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {filteredUtilityBills.length === 0 ? (
            <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 text-center text-xs text-[var(--text-secondary)]">
              No monthly utility bills matched your filter. Try clicking From Start or Reset.
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredUtilityBills.map((bill) => {
              const total =
                bill.rentAmount +
                bill.serviceCharge +
                bill.gasBill +
                (bill.electricityBill ?? 0) +
                (bill.waterBill ?? 0);

              return (
                <div
                  key={bill.id}
                  className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <p className="text-[var(--text-secondary)] truncate">
                        Flat {bill.flatNumber} · {bill.monthLabel}
                      </p>
                      <span
                        className={`font-bold shrink-0 whitespace-nowrap ${
                          bill.status === 'paid'
                            ? 'text-[#16A34A]'
                            : !bill.utilitiesFinalized
                            ? 'text-[#EF4444]'
                            : 'text-[#EAB364]'
                        }`}
                      >
                        {bill.status === 'paid'
                          ? 'Paid'
                          : !bill.utilitiesFinalized
                          ? 'Needs Elec/Water'
                          : 'Sent · Unpaid'}
                      </span>
                    </div>
                    <h4 className="text-xl font-extrabold tabular-nums">
                      {formatBDT(total, lang)}
                    </h4>
                  </div>

                  <div className="space-y-1.5 text-xs border-y border-[var(--border-hairline)] py-2.5">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">House Rent (Auto)</span>
                      <span className="font-semibold tabular-nums">{formatBDT(bill.rentAmount, lang)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Service Charge (Auto)</span>
                      <span className="font-semibold tabular-nums">{formatBDT(bill.serviceCharge, lang)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Gas (Titas)</span>
                      <span className="font-semibold tabular-nums">{formatBDT(bill.gasBill, lang)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Electricity (DESCO)</span>
                      <span className="font-bold tabular-nums">
                        {bill.electricityBill !== null ? formatBDT(bill.electricityBill, lang) : 'Pending Entry'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Water (WASA)</span>
                      <span className="font-bold tabular-nums">
                        {bill.waterBill !== null ? formatBDT(bill.waterBill, lang) : 'Pending Entry'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => openUtilityModal(bill)}
                      className="w-full min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                      style={
                        !bill.utilitiesFinalized
                          ? { backgroundColor: accent.primary, color: btnTextColor }
                          : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }
                      }
                    >
                      <Zap size={14} />
                      <span>
                        {bill.utilitiesFinalized
                          ? 'Edit Electricity / Water'
                          : 'Set Electricity & Water Bill'}
                      </span>
                    </button>

                    {bill.status === 'unpaid' && (
                      <div className="grid grid-cols-2 gap-2">
                        {onPayTenantBill && (
                          <button
                            type="button"
                            onClick={() => {
                              const ref = `CASH-${bill.flatNumber}-${Math.floor(1000 + Math.random() * 8999)}`;
                              onPayTenantBill(bill.id, 'Bank Receipt', ref);
                              onToast(`Marked Flat ${bill.flatNumber} (${bill.monthLabel}) paid · ${ref}`);
                            }}
                            className="min-h-[38px] rounded-xl bg-[#16A34A]/14 text-[#16A34A] px-2.5 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#16A34A]/20 whitespace-nowrap"
                          >
                            <Wallet size={13} />
                            <span>Mark Paid</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRemindedBillIds((prev) =>
                              prev.includes(bill.id) ? prev : [...prev, bill.id]
                            );
                            if (onRemindTenantBill) {
                              onRemindTenantBill(bill.flatNumber, bill.monthLabel);
                            } else {
                              onToast(`Sent reminder to Flat ${bill.flatNumber}`);
                            }
                          }}
                          className="min-h-[38px] rounded-xl bg-[var(--bg-elevated)] px-2.5 text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-85 whitespace-nowrap"
                        >
                          <Send size={13} style={{ color: accent.primary }} />
                          <span>
                            {remindedBillIds.includes(bill.id) ? 'Reminded ✓' : 'Remind'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </motion.div>
      )}

      {/* SUBTAB 5: TENANT LEAVE NOTICES */}
      {subTab === 'notices' && (
        <motion.div
          key="owner-notices"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold" style={{ color: accent.primary }}>
              <Filter size={14} />
              <span>Filter Leave Notices by Status & Intended Move-Out Date</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
              {(
                [
                  { id: 'all', label: `All (${leaveNotices.length})` },
                  { id: 'pending', label: 'Pending' },
                  { id: 'approved', label: 'Approved' },
                  { id: 'completed', label: 'Completed' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setLeaveStatusFilter(st.id)}
                  className={`min-h-[34px] rounded-lg px-2 text-xs font-bold whitespace-nowrap ${
                    leaveStatusFilter === st.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs items-end">
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Move-Out From
                </span>
                <input
                  type="date"
                  value={leaveDateFrom}
                  onChange={(e) => setLeaveDateFrom(e.target.value)}
                  aria-label="Leave notice from date"
                  className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Move-Out To
                </span>
                <input
                  type="date"
                  value={leaveDateTo}
                  onChange={(e) => setLeaveDateTo(e.target.value)}
                  aria-label="Leave notice to date"
                  className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setLeaveDateFrom(earliestOccupiedStart);
                  setLeaveDateTo('2028-12-31');
                  onToast(`Showing leave notices from earliest tenancy start (${earliestOccupiedStart})`);
                }}
                className={`min-h-[40px] rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 border whitespace-nowrap transition-all ${
                  leaveDateFrom === earliestOccupiedStart && leaveDateTo === '2028-12-31'
                    ? 'border-transparent shadow-sm'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                }`}
                style={
                  leaveDateFrom === earliestOccupiedStart && leaveDateTo === '2028-12-31'
                    ? { backgroundColor: accent.primary, color: btnTextColor }
                    : undefined
                }
              >
                <History size={13} className="shrink-0" />
                <span>From Start</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLeaveStatusFilter('all');
                  setLeaveDateFrom('2024-01-01');
                  setLeaveDateTo('2028-12-31');
                }}
                className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw size={13} className="shrink-0" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {filteredLeaveNotices.length === 0 ? (
            <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 text-center space-y-2">
              <BellRing size={26} className="mx-auto text-[var(--text-secondary)]" />
              <h4 className="text-sm font-bold">
                {leaveNotices.length === 0 ? 'No Active Move-Out Notices' : 'No Matching Leave Notices'}
              </h4>
              <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
                {leaveNotices.length === 0
                  ? "When a tenant with zero dues submits a leave notice (respecting each flat's notice period), it will appear here for approval and handover."
                  : 'Try adjusting the status or date filter, or click From Start / Reset.'}
              </p>
            </div>
          ) : (
            filteredLeaveNotices.map((notice) => (
              <div
                key={notice.id}
                className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      Flat {notice.flatNumber} · Policy: {notice.policyMonthsRequired} months notice · Requested {notice.requestedAt}
                    </div>
                    <h4 className="text-base font-bold mt-0.5">{notice.tenantName}</h4>
                    <p className="text-xs font-semibold text-[#10B981] mt-0.5">
                      Intended Move-Out Date: {notice.intendedMoveOutDate}
                    </p>
                  </div>
                  <span className="text-xs font-bold uppercase text-[#EAB364] shrink-0">
                    {notice.status}
                  </span>
                </div>

                {notice.reason && (
                  <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)] rounded-xl p-3">
                    &ldquo;{notice.reason}&rdquo;
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {notice.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => onUpdateLeaveStatus(notice.id, 'approved')}
                      className="min-h-[40px] rounded-xl text-xs font-bold"
                      style={{ backgroundColor: accent.primary, color: btnTextColor }}
                    >
                      Approve Move-Out Notice
                    </button>
                  )}
                  {notice.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => onUpdateLeaveStatus(notice.id, 'completed')}
                      className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 size={14} className="text-[#16A34A]" />
                      <span>Complete Handover & Archive Stay</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </motion.div>
      )}

      {/* SUBTAB 6: PUBLIC REVIEWS */}
      {subTab === 'reviews' && (
        <motion.div
          key="owner-reviews"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <ReviewsSection
            reviews={ownerReviews}
            accent={accent}
            defaultOwnerName={ownerName}
            leaseStartDate={earliestOccupiedStart}
            onToast={onToast}
          />
        </motion.div>
      )}
      </AnimatePresence>

      {/* MODAL 1: ADD TENANT / FLAT WITH LIVE SCREENING CHECK */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleAddSubmit}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="relative z-10 w-full max-w-lg max-h-[92dvh] rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)] shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    aria-label="Return"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <h3 className="text-base font-extrabold font-display">Add Tenant Manually</h3>
                </div>
                <button
                  type="submit"
                  className="min-h-[36px] rounded-xl px-4 text-xs font-extrabold"
                  style={{ backgroundColor: accent.primary, color: btnTextColor }}
                >
                  Save Tenant
                </button>
              </div>

              <div className="android-scroll flex-1 p-5 space-y-4 text-xs">
                <label className="block space-y-1.5">
                  <span className="font-semibold text-[var(--text-secondary)]">Select Flat</span>
                  <select
                    value={targetFlatId}
                    onChange={(e) => setTargetFlatId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
                  >
                    {vacantFlats.map((f) => (
                      <option key={f.id} value={f.id}>
                        Vacant Flat {f.flatNumber} ({f.sqft} sq ft)
                      </option>
                    ))}
                    <option value="new">+ Add New Flat Number</option>
                  </select>
                </label>

                {targetFlatId === 'new' && (
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="font-semibold text-[var(--text-secondary)]">Flat No.</span>
                      <input
                        required
                        type="text"
                        value={newFlatNum}
                        onChange={(e) => setNewFlatNum(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none border border-[var(--border-hairline)]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-[var(--text-secondary)]">Floor</span>
                      <input
                        type="number"
                        value={newFloor}
                        onChange={(e) => setNewFloor(Number(e.target.value))}
                        className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none border border-[var(--border-hairline)]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-[var(--text-secondary)]">Sq Ft</span>
                      <input
                        type="number"
                        value={newSqft}
                        onChange={(e) => setNewSqft(Number(e.target.value))}
                        className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none border border-[var(--border-hairline)]"
                      />
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Tenant Full Name</span>
                    <input
                      required
                      type="text"
                      value={tenName}
                      onChange={(e) => setTenName(e.target.value)}
                      placeholder="e.g. Nadia Rahman"
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none border border-[var(--border-hairline)]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Tenant Login Email</span>
                    <input
                      required
                      type="email"
                      value={tenEmail}
                      onChange={(e) => setTenEmail(e.target.value)}
                      placeholder="nadia@email.com"
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none border border-[var(--border-hairline)]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Phone</span>
                    <input
                      type="tel"
                      value={tenPhone}
                      onChange={(e) => setTenPhone(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none border border-[var(--border-hairline)]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">NID Number</span>
                    <input
                      type="text"
                      value={tenNid}
                      onChange={(e) => setTenNid(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-mono-tabular outline-none border border-[var(--border-hairline)]"
                    />
                  </label>
                </div>

                {/* Live Tenant Mobility Screening Alert */}
                {addModalScreeningMatch && (
                  <div
                    className={`rounded-2xl p-3.5 border flex items-start gap-2.5 ${
                      addModalScreeningMatch.houseChangesCount >= 3
                        ? 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]'
                        : 'bg-[#EAB364]/10 border-[#EAB364]/30 text-[#EAB364]'
                    }`}
                  >
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-extrabold">
                        Screening Match: {addModalScreeningMatch.tenantName} ({addModalScreeningMatch.mobilityTier})
                      </div>
                      <div className="text-[11px] opacity-90">
                        Changed houses <strong>{addModalScreeningMatch.houseChangesCount} times</strong> · Avg stay{' '}
                        <strong>{addModalScreeningMatch.avgStayMonths} months/flat</strong> ·{' '}
                        {addModalScreeningMatch.duesIssueCount > 0
                          ? `${addModalScreeningMatch.duesIssueCount} unpaid exit flag`
                          : 'All prior dues cleared'}
                      </div>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl bg-[var(--bg-elevated)]/70 p-3.5 space-y-3 border border-[var(--border-hairline)]">
                  <div className="font-bold text-[var(--text-primary)]">
                    Auto-Repeating Monthly Charges & Deposit (BDT)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] text-[var(--text-secondary)]">Rent / mo</span>
                      <input
                        type="number"
                        value={initRent}
                        onChange={(e) => setInitRent(Number(e.target.value))}
                        className="w-full min-h-[40px] rounded-xl bg-[var(--bg-surface)] px-2.5 text-sm font-bold tabular-nums outline-none"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[var(--text-secondary)]">Service / mo</span>
                      <input
                        type="number"
                        value={initService}
                        onChange={(e) => setInitService(Number(e.target.value))}
                        className="w-full min-h-[40px] rounded-xl bg-[var(--bg-surface)] px-2.5 text-sm font-bold tabular-nums outline-none"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[var(--text-secondary)]">Gas Bill</span>
                      <input
                        type="number"
                        value={initGas}
                        onChange={(e) => setInitGas(Number(e.target.value))}
                        className="w-full min-h-[40px] rounded-xl bg-[var(--bg-surface)] px-2.5 text-sm font-bold tabular-nums outline-none"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[var(--text-secondary)]">Deposit</span>
                      <input
                        type="number"
                        value={initDeposit}
                        onChange={(e) => setInitDeposit(Number(e.target.value))}
                        className="w-full min-h-[40px] rounded-xl bg-[var(--bg-surface)] px-2.5 text-sm font-bold tabular-nums outline-none"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Initial Elec</span>
                    <input
                      type="number"
                      value={initElec}
                      onChange={(e) => setInitElec(Number(e.target.value))}
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-2.5 text-sm tabular-nums outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Initial Water</span>
                    <input
                      type="number"
                      value={initWater}
                      onChange={(e) => setInitWater(Number(e.target.value))}
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-2.5 text-sm tabular-nums outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Leave Policy (mo)</span>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={initNoticeMonths}
                      onChange={(e) => setInitNoticeMonths(Math.max(2, Number(e.target.value)))}
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-2.5 text-sm font-bold tabular-nums outline-none"
                    />
                  </label>
                </div>

                <p className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-[#16A34A] shrink-0" />
                  <span>
                    Minimum initial leave policy is 2 months. Owner {ownerName} ({ownerEmail}) remains linked.
                  </span>
                </p>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: EDIT TENANT DETAILS, TRANSFER FLAT OR END TENANCY */}
      <AnimatePresence>
        {editingTenantFlat && editingTenantFlat.tenant && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingTenantFlat(null)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSaveTenantEdit}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="relative z-10 w-full max-w-md max-h-[92dvh] rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl flex flex-col overflow-hidden text-xs"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)] shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingTenantFlat(null)}
                    aria-label="Return"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <div>
                    <h3 className="text-base font-extrabold font-display">
                      Edit Flat {editingTenantFlat.flatNumber} Tenant
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Only owners can modify tenant records
                    </p>
                  </div>
                </div>
                <button
                  type="submit"
                  className="min-h-[36px] rounded-xl px-4 text-xs font-extrabold"
                  style={{ backgroundColor: accent.primary, color: btnTextColor }}
                >
                  Save
                </button>
              </div>

              <div className="android-scroll flex-1 p-5 space-y-3.5">
                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Full Name</span>
                  <input
                    required
                    type="text"
                    value={editTenName}
                    onChange={(e) => setEditTenName(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Login Email</span>
                    <input
                      required
                      type="email"
                      value={editTenEmail}
                      onChange={(e) => setEditTenEmail(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Phone</span>
                    <input
                      required
                      type="tel"
                      value={editTenPhone}
                      onChange={(e) => setEditTenPhone(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">NID Number</span>
                    <input
                      required
                      type="text"
                      value={editTenNid}
                      onChange={(e) => setEditTenNid(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-mono-tabular outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Move-In Date</span>
                    <input
                      type="date"
                      value={editTenMoveIn}
                      onChange={(e) => setEditTenMoveIn(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-mono-tabular outline-none"
                    />
                  </label>
                </div>

                {vacantFlats.length > 0 && (
                  <label className="block space-y-1 pt-1">
                    <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                      <ArrowRightLeft size={13} style={{ color: accent.primary }} />
                      <span>Transfer Tenant to Another Flat (Optional)</span>
                    </span>
                    <select
                      value={transferFlatId}
                      onChange={(e) => setTransferFlatId(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none border border-[var(--border-hairline)]"
                    >
                      <option value="">Keep in Flat {editingTenantFlat.flatNumber}</option>
                      {vacantFlats.map((vf) => (
                        <option key={vf.id} value={vf.id}>
                          Transfer to Vacant Flat {vf.flatNumber} (Archives {editingTenantFlat.flatNumber} to history)
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <div className="pt-2 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => {
                      const flatId = editingTenantFlat.id;
                      setEditingTenantFlat(null);
                      onVacateFlat(flatId, 'Tenancy closed by Owner');
                    }}
                    className="w-full min-h-[42px] rounded-xl bg-[#EF4444]/12 text-[#EF4444] font-bold hover:bg-[#EF4444]/20"
                  >
                    End Tenancy & Archive to Previous Houses
                  </button>
                </div>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: EDIT RECURRING RENT & LEAVE POLICY */}
      <AnimatePresence>
        {editingFlat && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingFlat(null)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSaveTerms}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 shadow-2xl space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingFlat(null)}
                    aria-label="Return"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <div>
                    <h3 className="text-base font-extrabold font-display">
                      Flat {editingFlat.flatNumber} Standing Terms
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Updated amounts repeat automatically every future month
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Monthly Rent (BDT)</span>
                  <input
                    type="number"
                    required
                    value={editRent}
                    onChange={(e) => setEditRent(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-bold tabular-nums outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Service Charge (BDT)</span>
                  <input
                    type="number"
                    required
                    value={editService}
                    onChange={(e) => setEditService(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-bold tabular-nums outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Gas Bill (BDT)</span>
                  <input
                    type="number"
                    required
                    value={editGas}
                    onChange={(e) => setEditGas(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-bold tabular-nums outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Security Deposit (BDT)</span>
                  <input
                    type="number"
                    required
                    value={editDeposit}
                    onChange={(e) => setEditDeposit(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-bold tabular-nums outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Leave Notice (Months)</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={editNoticeMonths}
                    onChange={(e) => setEditNoticeMonths(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-bold tabular-nums outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Revision Note</span>
                  <input
                    type="text"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none"
                  />
                </label>
              </div>

              {editingFlat.rentHistory.length > 0 && (
                <div className="rounded-2xl bg-[var(--bg-elevated)]/70 p-3 space-y-2 max-h-32 overflow-y-auto">
                  <div className="text-[11px] font-bold text-[var(--text-secondary)]">
                    Rate Revision Log ({editingFlat.rentHistory.length})
                  </div>
                  {editingFlat.rentHistory.map((rev) => (
                    <div
                      key={rev.id}
                      className="flex items-center justify-between gap-2 text-[11px] border-t border-[var(--border-hairline)] pt-1.5 first:border-0 first:pt-0"
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{rev.note}</div>
                        <div className="text-[var(--text-secondary)] font-mono-tabular">{rev.date}</div>
                      </div>
                      <div className="font-extrabold tabular-nums shrink-0">
                        {formatBDT(rev.rentAmount, lang)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl text-sm font-extrabold"
                style={{ backgroundColor: accent.primary, color: btnTextColor }}
              >
                Save Standing Rates
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 4: SET MONTHLY ELECTRICITY & WATER BILL */}
      <AnimatePresence>
        {editingBill && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingBill(null)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSaveUtilities}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 shadow-2xl space-y-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingBill(null)}
                    aria-label="Return"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <div>
                    <h3 className="text-base font-extrabold font-display">
                      Flat {editingBill.flatNumber} · {editingBill.monthLabel}
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Rent ({formatBDT(editingBill.rentAmount, lang)}) & Service ({formatBDT(editingBill.serviceCharge, lang)}) auto-applied
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={fillPreviousMonthUtilities}
                  className="rounded-xl bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-bold hover:opacity-85 shrink-0"
                >
                  Copy Prev
                </button>
              </div>

              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Zap size={13} className="text-[#EAB364]" />
                    <span>Electricity Bill (DESCO) in BDT</span>
                  </span>
                  <input
                    type="number"
                    required
                    value={elecInput}
                    onChange={(e) => setElecInput(e.target.value)}
                    placeholder="e.g. 2850"
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm font-bold tabular-nums outline-none border border-[var(--border-hairline)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Droplets size={13} className="text-[#0EA5E9]" />
                    <span>Water Bill (WASA) in BDT</span>
                  </span>
                  <input
                    type="number"
                    required
                    value={waterInput}
                    onChange={(e) => setWaterInput(e.target.value)}
                    placeholder="e.g. 850"
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm font-bold tabular-nums outline-none border border-[var(--border-hairline)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Flame size={13} className="text-[#10B981]" />
                    <span>Gas Bill (Titas) in BDT</span>
                  </span>
                  <input
                    type="number"
                    required
                    value={gasInput}
                    onChange={(e) => setGasInput(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm font-bold tabular-nums outline-none border border-[var(--border-hairline)]"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl text-sm font-extrabold"
                style={{ backgroundColor: accent.primary, color: btnTextColor }}
              >
                Publish Monthly Bill to Tenant
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 5: EDIT WHOLE BUILDING INFORMATION */}
      <AnimatePresence>
        {showBuildingModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBuildingModal(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={(e) => {
                e.preventDefault();
                onUpdateBuildingProfile(bldgDraft);
                setShowBuildingModal(false);
                onToast('Building profile updated');
              }}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="relative z-10 w-full max-w-md max-h-[92dvh] rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl flex flex-col overflow-hidden text-xs"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)] shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowBuildingModal(false)}
                    aria-label="Return"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <h3 className="text-base font-extrabold font-display">Edit Building Profile</h3>
                </div>
                <button
                  type="submit"
                  className="min-h-[36px] rounded-xl px-4 text-xs font-extrabold"
                  style={{ backgroundColor: accent.primary, color: btnTextColor }}
                >
                  Save
                </button>
              </div>

              <div className="android-scroll flex-1 p-5 space-y-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Building Name</span>
                  <input
                    required
                    type="text"
                    value={bldgDraft.name}
                    onChange={(e) => setBldgDraft({ ...bldgDraft, name: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Address</span>
                  <input
                    required
                    type="text"
                    value={bldgDraft.address}
                    onChange={(e) => setBldgDraft({ ...bldgDraft, address: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none"
                  />
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Floors</span>
                    <input
                      type="number"
                      value={bldgDraft.totalFloors}
                      onChange={(e) =>
                        setBldgDraft({ ...bldgDraft, totalFloors: Number(e.target.value) })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm tabular-nums outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Total Units</span>
                    <input
                      type="number"
                      value={bldgDraft.totalUnits}
                      onChange={(e) =>
                        setBldgDraft({ ...bldgDraft, totalUnits: Number(e.target.value) })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm tabular-nums outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Default Leave (mo)</span>
                    <input
                      type="number"
                      min={2}
                      value={bldgDraft.defaultLeaveMonths}
                      onChange={(e) =>
                        setBldgDraft({
                          ...bldgDraft,
                          defaultLeaveMonths: Math.max(2, Number(e.target.value)),
                        })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm tabular-nums outline-none"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Caretaker Name</span>
                    <input
                      type="text"
                      value={bldgDraft.caretakerName}
                      onChange={(e) =>
                        setBldgDraft({ ...bldgDraft, caretakerName: e.target.value })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">Caretaker Phone</span>
                    <input
                      type="tel"
                      value={bldgDraft.caretakerPhone}
                      onChange={(e) =>
                        setBldgDraft({ ...bldgDraft, caretakerPhone: e.target.value })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Generator Spec</span>
                  <input
                    type="text"
                    value={bldgDraft.generatorSpec}
                    onChange={(e) =>
                      setBldgDraft({ ...bldgDraft, generatorSpec: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">Water Supply</span>
                  <input
                    type="text"
                    value={bldgDraft.waterSource}
                    onChange={(e) =>
                      setBldgDraft({ ...bldgDraft, waterSource: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3 text-sm outline-none"
                  />
                </label>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

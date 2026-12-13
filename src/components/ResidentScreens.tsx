import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  DoorOpen,
  Download,
  FileUp,
  History,
  KeyRound,
  Lock,
  Package,
  Phone,
  Plus,
  QrCode,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Wrench,
} from 'lucide-react';
import {
  AccentPreset,
  AccountType,
  ComplaintTicket,
  DensityMode,
  DomesticStaff,
  FlatInfo,
  GateVisitor,
  GuestPass,
  Language,
  LeaveNotice,
  ManagedFlat,
  MonthlyBill,
  OwnerReview,
  SocietyNotice,
  SocietyPoll,
  TenantMonthlyBill,
  TenantResidenceHistory,
  VisitorStatus,
} from '../types/thikana';
import { BUILDING_IMAGE } from '../data/mockData';
import { formatBDT, getContrastText, t } from '../data/localization';
import { QrCodeMatrix } from './QrCodeMatrix';
import { ReviewsSection } from './ReviewsSection';

interface ResidentScreensProps {
  activeTab: string;
  onChangeTab: (tab: string) => void;
  flat: FlatInfo;
  residentNameOverride?: string;
  accountType?: AccountType;
  managedFlat?: ManagedFlat | null;
  tenantBills?: TenantMonthlyBill[];
  tenantPastStays?: TenantResidenceHistory[];
  initialBillingSubTab?: 'bills' | 'leave' | 'history' | 'community' | 'reviews';
  onPayTenantBill?: (
    billId: string,
    method: TenantMonthlyBill['paymentMethod'],
    txId: string
  ) => void;
  leaveNotices?: LeaveNotice[];
  onSubmitLeaveNotice?: (payload: {
    flatId: string;
    flatNumber: string;
    tenantName: string;
    tenantEmail: string;
    intendedMoveOutDate: string;
    policyMonthsRequired: number;
    reason: string;
  }) => void;
  ownerReviews?: OwnerReview[];
  onSubmitReview?: (review: Omit<OwnerReview, 'id' | 'date'>) => void;
  pendingOwnerAlerts?: number;
  lang: Language;
  accent: AccentPreset;
  density: DensityMode;
  visitors: GateVisitor[];
  onUpdateVisitorStatus: (id: string, status: VisitorStatus) => void;
  guestPasses: GuestPass[];
  onCreateGuestPass: (pass: Omit<GuestPass, 'id' | 'passCode' | 'status'>) => void;
  bills: MonthlyBill[];
  onPayBill: (
    billId: string,
    method: MonthlyBill['paymentMethod'],
    txId: string
  ) => void;
  staff: DomesticStaff[];
  onToggleStaffNotify: (id: string, field: 'notifyEntry' | 'notifyExit') => void;
  onAddStaff: (item: Omit<DomesticStaff, 'id' | 'isInside' | 'lastActivity'>) => void;
  notices: SocietyNotice[];
  polls: SocietyPoll[];
  onVotePoll: (pollId: string, optionId: string) => void;
  complaints: ComplaintTicket[];
  onCreateComplaint: (ticket: Omit<ComplaintTicket, 'id' | 'createdAt' | 'status' | 'assignedTo'>) => void;
  onToast: (msg: string) => void;
}

function addMonthsIso(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function ResidentScreens({
  activeTab,
  onChangeTab,
  flat,
  residentNameOverride,
  accountType = 'owner',
  managedFlat = null,
  tenantBills = [],
  tenantPastStays = [],
  initialBillingSubTab,
  onPayTenantBill,
  leaveNotices = [],
  onSubmitLeaveNotice,
  ownerReviews = [],
  onSubmitReview,
  pendingOwnerAlerts = 0,
  lang,
  accent,
  density,
  visitors,
  onUpdateVisitorStatus,
  guestPasses,
  onCreateGuestPass,
  bills,
  onPayBill,
  staff,
  onToggleStaffNotify,
  onAddStaff,
  notices,
  polls,
  onVotePoll,
  complaints,
  onCreateComplaint,
  onToast,
}: ResidentScreensProps) {
  const pad = density === 'compact' ? 'p-3.5' : 'p-5';
  const gap = density === 'compact' ? 'gap-3' : 'gap-4';
  const btnTextColor = getContrastText(accent.primary);
  const isTenantAccount = accountType === 'tenant';

  const [billingSubTab, setBillingSubTab] = useState<
    'bills' | 'leave' | 'history' | 'community' | 'reviews'
  >(initialBillingSubTab ?? 'bills');

  useEffect(() => {
    if (initialBillingSubTab) {
      setBillingSubTab(initialBillingSubTab);
    }
  }, [initialBillingSubTab]);

  // Interactive modals / sheets
  const [selectedVisitor, setSelectedVisitor] = useState<GateVisitor | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<SocietyNotice | null>(null);
  const [paySheetBill, setPaySheetBill] = useState<MonthlyBill | null>(null);
  const [paySheetTenantBill, setPaySheetTenantBill] = useState<TenantMonthlyBill | null>(null);
  const [receiptBill, setReceiptBill] = useState<MonthlyBill | null>(null);
  const [payMethod, setPayMethod] = useState<MonthlyBill['paymentMethod']>('bKash');
  const [payRefInput, setPayRefInput] = useState('');
  const [isProcessingPay, setIsProcessingPay] = useState(false);
  const [showRentHistory, setShowRentHistory] = useState(false);

  // Rent & Utility Bill + Residency History Date Filters
  const tenantLeaseStart = managedFlat?.tenant?.moveInDate ?? '2025-03-01';
  const [billStatusFilter, setBillStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [billDateFrom, setBillDateFrom] = useState<string>('2026-01-01');
  const [billDateTo, setBillDateTo] = useState<string>('2027-12-31');

  const earliestPastStayStart = useMemo(() => {
    const dates = tenantPastStays.map((s) => s.moveInDate).sort();
    return dates[0] ?? tenantLeaseStart;
  }, [tenantPastStays, tenantLeaseStart]);
  const [historyDateFrom, setHistoryDateFrom] = useState<string>('2020-01-01');
  const [historyDateTo, setHistoryDateTo] = useState<string>('2027-12-31');

  // Leave notice form state
  const requiredNoticeMonths = managedFlat?.leaveNoticeMonths ?? 2;
  const minMoveOutDate = useMemo(() => addMonthsIso(requiredNoticeMonths), [requiredNoticeMonths]);
  const [moveOutDate, setMoveOutDate] = useState(minMoveOutDate);
  const [leaveReason, setLeaveReason] = useState('');

  useEffect(() => {
    setMoveOutDate(minMoveOutDate);
  }, [minMoveOutDate]);

  const [showGuestPassModal, setShowGuestPassModal] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestWindow, setGuestWindow] = useState('5:00 PM – 10:00 PM');

  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [cmpTitle, setCmpTitle] = useState('');
  const [cmpCategory, setCmpCategory] = useState<ComplaintTicket['category']>('Electrical');
  const [cmpDesc, setCmpDesc] = useState('');
  const [cmpPhoto, setCmpPhoto] = useState(true);

  const [showRooftopModal, setShowRooftopModal] = useState(false);
  const [rooftopDate, setRooftopDate] = useState('2026-12-22');
  const [rooftopSlot, setRooftopSlot] = useState('Evening (5 PM – 10 PM)');

  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('Domestic Help (Bua)');
  const [newStaffPhone, setNewStaffPhone] = useState('');

  // SOS Panic Long Press state
  const [sosProgress, setSosProgress] = useState(0);
  const [sosActive, setSosActive] = useState(false);
  const sosTimerRef = useRef<number | null>(null);

  const startSosHold = () => {
    if (sosActive) return;
    const start = Date.now();
    const duration = 1400;
    sosTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setSosProgress(pct);
      if (pct >= 100) {
        if (sosTimerRef.current) window.clearInterval(sosTimerRef.current);
        setSosActive(true);
        setSosProgress(0);
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate([120, 60, 120]);
        }
        onToast(t(lang, 'sosTriggered'));
      }
    }, 30);
  };

  const cancelSosHold = () => {
    if (sosTimerRef.current) {
      window.clearInterval(sosTimerRef.current);
      sosTimerRef.current = null;
    }
    setSosProgress(0);
  };

  useEffect(() => {
    return () => {
      if (sosTimerRef.current) window.clearInterval(sosTimerRef.current);
    };
  }, []);

  const currentBill = bills[0];
  const currentTotal = currentBill
    ? currentBill.items.reduce((acc, item) => acc + item.amount, 0)
    : 0;

  // Strictly scope visitors, passes, and staff to the tenant's respective flat when logged in as Tenant
  const scopedVisitors = useMemo(
    () =>
      isTenantAccount
        ? visitors.filter((v) => v.flatNumber === flat.flatNumber)
        : visitors,
    [isTenantAccount, visitors, flat.flatNumber]
  );
  const scopedGuestPasses = useMemo(
    () =>
      isTenantAccount
        ? guestPasses.filter((g) => g.flatNumber === flat.flatNumber)
        : guestPasses,
    [isTenantAccount, guestPasses, flat.flatNumber]
  );
  const scopedStaff = useMemo(
    () =>
      isTenantAccount
        ? staff.filter((s) => s.flatNumber === flat.flatNumber)
        : staff,
    [isTenantAccount, staff, flat.flatNumber]
  );

  const pendingVisitors = scopedVisitors.filter((v) => v.status === 'pending');

  const myTenantBills = useMemo(() => {
    if (!managedFlat) return [];
    return tenantBills.filter((b) => b.flatId === managedFlat.id);
  }, [managedFlat, tenantBills]);

  const filteredMyTenantBills = useMemo(() => {
    const fromYm = billDateFrom ? billDateFrom.slice(0, 7) : '';
    const toYm = billDateTo ? billDateTo.slice(0, 7) : '';
    return myTenantBills.filter((b) => {
      if (billStatusFilter !== 'all' && b.status !== billStatusFilter) return false;
      if (fromYm && b.monthKey < fromYm) return false;
      if (toYm && b.monthKey > toYm) return false;
      return true;
    });
  }, [myTenantBills, billStatusFilter, billDateFrom, billDateTo]);

  const filteredPastStays = useMemo(() => {
    return tenantPastStays.filter((stay) => {
      const stayEnd = stay.moveOutDate ?? '2099-12-31';
      if (historyDateFrom && stayEnd < historyDateFrom) return false;
      if (historyDateTo && stay.moveInDate > historyDateTo) return false;
      return true;
    });
  }, [tenantPastStays, historyDateFrom, historyDateTo]);

  const filteredSocietyBills = useMemo(() => {
    return bills.filter((bill) => {
      if (billStatusFilter === 'paid' && bill.status !== 'paid') return false;
      if (billStatusFilter === 'unpaid' && bill.status === 'paid') return false;
      return true;
    });
  }, [bills, billStatusFilter]);

  const currentTenantBill = myTenantBills[0] ?? null;
  const tenantBillTotal = (b: TenantMonthlyBill) =>
    b.rentAmount +
    b.serviceCharge +
    b.gasBill +
    (b.electricityBill ?? 0) +
    (b.waterBill ?? 0);

  const unpaidTenantBills = myTenantBills.filter((b) => b.status === 'unpaid');
  const unpaidTenantTotal = unpaidTenantBills.reduce((s, b) => s + tenantBillTotal(b), 0);

  const myLeaveNotice = useMemo(
    () =>
      managedFlat
        ? leaveNotices.find((l) => l.flatId === managedFlat.id) ?? null
        : null,
    [leaveNotices, managedFlat]
  );

  const handleConfirmPayment = () => {
    if (!paySheetBill && !paySheetTenantBill) return;
    setIsProcessingPay(true);
    window.setTimeout(() => {
      const generatedTx =
        payMethod === 'Bank Receipt'
          ? payRefInput.trim() || 'BANK-SLIP-7721'
          : `${payMethod?.slice(0, 2).toUpperCase()}${Math.floor(100000 + Math.random() * 899999)}`;
      if (paySheetTenantBill && onPayTenantBill) {
        onPayTenantBill(paySheetTenantBill.id, payMethod, generatedTx);
        setPaySheetTenantBill(null);
      } else if (paySheetBill) {
        onPayBill(paySheetBill.id, payMethod, generatedTx);
        setPaySheetBill(null);
      }
      setIsProcessingPay(false);
      setPayRefInput('');
      onToast(
        lang === 'bn'
          ? `পেমেন্ট সফল হয়েছে (${generatedTx})`
          : `Payment verified via ${payMethod} · ${generatedTx}`
      );
    }, 650);
  };

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedFlat || !onSubmitLeaveNotice) return;
    if (unpaidTenantTotal > 0) {
      onToast('Clear all unpaid dues before applying for house leave');
      return;
    }
    if (moveOutDate < minMoveOutDate) {
      onToast(`Minimum ${requiredNoticeMonths} months notice is required for Flat ${managedFlat.flatNumber}`);
      return;
    }
    onSubmitLeaveNotice({
      flatId: managedFlat.id,
      flatNumber: managedFlat.flatNumber,
      tenantName: residentNameOverride || managedFlat.tenant?.name || 'Tenant',
      tenantEmail: managedFlat.tenant?.email || 'tenant@email.com',
      intendedMoveOutDate: moveOutDate,
      policyMonthsRequired: requiredNoticeMonths,
      reason: leaveReason.trim() || 'Relocating for work',
    });
    setLeaveReason('');
    onToast(`Leave notice sent to Owner ${managedFlat.ownerName}`);
  };

  const handleCreatePass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    onCreateGuestPass({
      guestName: guestName.trim(),
      phone: guestPhone.trim() || '+880 1700-000000',
      flatNumber: flat.flatNumber,
      validDate: 'Today',
      timeWindow: guestWindow,
    });
    setGuestName('');
    setGuestPhone('');
    setShowGuestPassModal(false);
    onToast(
      lang === 'bn' ? 'অতিথির কিউআর পাস তৈরি হয়েছে' : 'Digital QR Guest Pass generated'
    );
  };

  const handleSubmitComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmpTitle.trim()) return;
    onCreateComplaint({
      title: cmpTitle.trim(),
      titleBn: cmpTitle.trim(),
      category: cmpCategory,
      description: cmpDesc.trim() || 'Submitted via Thikana Resident App',
      hasPhoto: cmpPhoto,
    });
    setCmpTitle('');
    setCmpDesc('');
    setShowComplaintModal(false);
    onToast(lang === 'bn' ? 'অভিযোগ টিকিট জমা হয়েছে' : 'Maintenance ticket submitted');
  };

  const exportTenantStatementCsv = () => {
    const header = [
      'Flat',
      'Month',
      'Due Date',
      'Rent (BDT)',
      'Service (BDT)',
      'Gas (BDT)',
      'Electricity (BDT)',
      'Water (BDT)',
      'Total (BDT)',
      'Status',
      'Payment Ref',
    ].join(',');
    const rows = filteredMyTenantBills.map((tb) => {
      const total = tenantBillTotal(tb);
      return [
        `"Flat ${tb.flatNumber}"`,
        `"${tb.monthLabel}"`,
        tb.dueDate,
        tb.rentAmount,
        tb.serviceCharge,
        tb.gasBill,
        tb.electricityBill ?? 0,
        tb.waterBill ?? 0,
        total,
        tb.status.toUpperCase(),
        `"${tb.transactionId ?? 'Pending'}"`,
      ].join(',');
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `thikana-flat-${flat.flatNumber}-statement.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast(`Downloaded Flat ${flat.flatNumber} statement (${filteredMyTenantBills.length} bills)`);
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim()) return;
    onAddStaff({
      name: newStaffName.trim(),
      nameBn: newStaffName.trim(),
      role: newStaffRole,
      roleBn: newStaffRole,
      phone: newStaffPhone.trim() || '+880 1700-000000',
      flatNumber: flat.flatNumber,
      notifyEntry: true,
      notifyExit: true,
    });
    setNewStaffName('');
    setNewStaffPhone('');
    setShowAddStaffModal(false);
    onToast(lang === 'bn' ? 'স্টাফ প্রোফাইল যুক্ত হয়েছে' : 'Registered in Domestic Tracker');
  };

  return (
    <div className="space-y-5">
      {activeTab === 'home' && (
        <motion.div
          key="res-home"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-5"
        >
          {/* Personalized Greeting & Building Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] min-h-[210px] flex flex-col justify-between">
              <img
                src={BUILDING_IMAGE}
                alt="Greenview Heights Dhanmondi"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25" />

              <div className="relative z-10 flex items-center justify-between p-5 text-white/90 text-xs">
                <span>
                  {lang === 'bn' ? flat.buildingBn : flat.buildingName} ·{' '}
                  {lang === 'bn' ? flat.addressBn : flat.address}
                </span>
              </div>

              <div className="relative z-10 p-5 pt-8 text-white">
                <p className="text-xs font-medium text-white/80">
                  {t(lang, 'greetingMorning')},
                </p>
                <h2 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                  {residentNameOverride || (lang === 'bn' ? flat.residentNameBn : flat.residentName)} · Flat{' '}
                  {flat.flatNumber}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-white/80">
                  <span>{lang === 'bn' ? flat.ownershipBn : flat.ownership}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{flat.sqft} sq ft</span>
                  <span aria-hidden="true">·</span>
                  <span>Intercom 501</span>
                </div>
              </div>
            </div>

            {/* Current Month Bill Summary + Quick Pay (Tenant shows full Rent + Utilities, Owner shows Society Bill) */}
            {isTenantAccount && (!managedFlat || !currentTenantBill) ? (
              <div
                className={`lg:col-span-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col justify-between`}
              >
                <div>
                  <p className="text-xs font-semibold text-[#EAB364]">
                    {managedFlat ? `Flat ${managedFlat.flatNumber} · Active Lease` : 'Between Homes'}
                  </p>
                  <h3 className="mt-1 text-xl font-extrabold font-display">
                    {managedFlat
                      ? `${managedFlat.buildingName} · Flat ${managedFlat.flatNumber}`
                      : 'No Active Flat Assigned'}
                  </h3>
                  <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {managedFlat
                      ? `Monthly rent (${formatBDT(managedFlat.recurringRent, lang)}) and terms are managed by ${managedFlat.ownerName}. Waiting for first monthly bill cycle.`
                      : `Your previous flat stays (${tenantPastStays.length}) remain safely archived under Previous Houses.`}
                  </p>
                </div>

                {tenantPastStays.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBillingSubTab('history');
                      onChangeTab('billing');
                    }}
                    className="mt-4 w-full min-h-[46px] rounded-xl bg-[var(--bg-elevated)] px-4 text-xs font-bold flex items-center justify-between hover:opacity-85"
                  >
                    <span className="flex items-center gap-2">
                      <History size={15} style={{ color: accent.primary }} />
                      <span>View Previous Houses ({tenantPastStays.length})</span>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>
            ) : isTenantAccount && managedFlat && currentTenantBill ? (
              <div
                className={`lg:col-span-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col justify-between`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      Flat {managedFlat.flatNumber} · {currentTenantBill.monthLabel}
                    </p>
                    <p className="mt-1.5 text-3xl font-extrabold tracking-tight tabular-nums">
                      {formatBDT(tenantBillTotal(currentTenantBill), lang)}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      currentTenantBill.status === 'paid'
                        ? 'text-[#16A34A]'
                        : !currentTenantBill.utilitiesFinalized
                        ? 'text-[#EAB364]'
                        : 'text-[#D97706]'
                    }`}
                  >
                    {currentTenantBill.status === 'paid'
                      ? t(lang, 'paidBadge')
                      : !currentTenantBill.utilitiesFinalized
                      ? 'Awaiting Elec/Water'
                      : `Due ${currentTenantBill.dueDate}`}
                  </span>
                </div>

                <div className="my-4 space-y-1.5 text-xs text-[var(--text-secondary)]">
                  <div className="flex justify-between">
                    <span>House Rent (Auto-Repeating)</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {formatBDT(currentTenantBill.rentAmount, lang)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Service Charge (Auto-Repeating)</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {formatBDT(currentTenantBill.serviceCharge, lang)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Gas · Electricity · Water</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {currentTenantBill.utilitiesFinalized
                        ? formatBDT(
                            currentTenantBill.gasBill +
                              (currentTenantBill.electricityBill ?? 0) +
                              (currentTenantBill.waterBill ?? 0),
                            lang
                          )
                        : 'Owner Entering'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {currentTenantBill.status === 'paid' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setBillingSubTab('bills');
                        onChangeTab('billing');
                      }}
                      className="flex-1 min-h-[46px] rounded-xl bg-[var(--bg-elevated)] px-4 text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                    >
                      <CheckCircle2 size={16} className="text-[#16A34A]" />
                      <span>View Lease & Bills</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPaySheetTenantBill(currentTenantBill)}
                      className="flex-1 min-h-[46px] rounded-xl px-4 text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-[0.98]"
                      style={{ backgroundColor: accent.primary, color: btnTextColor }}
                    >
                      <CreditCard size={16} />
                      <span>{t(lang, 'payNow')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setBillingSubTab('bills');
                      onChangeTab('billing');
                    }}
                    className="min-h-[46px] min-w-[46px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center hover:opacity-85"
                    aria-label="Open full lease billing"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`lg:col-span-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col justify-between`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      {t(lang, 'monthlyDue')} ·{' '}
                      {lang === 'bn' ? currentBill.monthBn : currentBill.month}
                    </p>
                    <p className="mt-1.5 text-3xl font-extrabold tracking-tight tabular-nums">
                      {formatBDT(currentTotal, lang)}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      currentBill.status === 'paid' ? 'text-[#16A34A]' : 'text-[#D97706]'
                    }`}
                  >
                    {currentBill.status === 'paid'
                      ? t(lang, 'paidBadge')
                      : `Due ${currentBill.dueDate}`}
                  </span>
                </div>

                <div className="my-4 space-y-1.5 text-xs text-[var(--text-secondary)]">
                  {currentBill.items.slice(0, 3).map((it) => (
                    <div key={it.id} className="flex justify-between">
                      <span>{lang === 'bn' ? it.labelBn : it.label}</span>
                      <span className="font-medium text-[var(--text-primary)] tabular-nums">
                        {formatBDT(it.amount, lang)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  {currentBill.status === 'paid' ? (
                    <button
                      type="button"
                      onClick={() => setReceiptBill(currentBill)}
                      className="flex-1 min-h-[46px] rounded-xl bg-[var(--bg-elevated)] px-4 text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                    >
                      <Download size={16} />
                      <span>{t(lang, 'downloadReceipt')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPaySheetBill(currentBill)}
                      className="flex-1 min-h-[46px] rounded-xl px-4 text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-[0.98]"
                      style={{ backgroundColor: accent.primary, color: btnTextColor }}
                    >
                      <CreditCard size={16} />
                      <span>{t(lang, 'payNow')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onChangeTab('billing')}
                    className="min-h-[46px] min-w-[46px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center hover:opacity-85"
                    aria-label="Open full billing"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions Responsive Grid (All buttons visible on mobile) + Long-Press SOS */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--text-secondary)] px-1">
              {t(lang, 'quickActions')}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {accountType === 'owner' ? (
                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => onChangeTab('flats')}
                  className="min-h-[76px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 text-left flex flex-col justify-between hover:bg-[var(--bg-elevated)]/60 transition-colors"
                >
                  <div className="flex items-center justify-between w-full">
                    <KeyRound size={20} style={{ color: accent.primary }} />
                    {pendingOwnerAlerts > 0 && (
                      <span className="text-[11px] font-extrabold text-[#EAB364] tabular-nums">
                        {pendingOwnerAlerts} pending
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold truncate w-full">
                    My Flats & Tenants
                  </span>
                </motion.button>
              ) : (
                <>
                  <motion.button
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => {
                      setBillingSubTab('leave');
                      onChangeTab('billing');
                    }}
                    className="min-h-[76px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 text-left flex flex-col justify-between hover:bg-[var(--bg-elevated)]/60 transition-colors"
                  >
                    <DoorOpen size={20} style={{ color: accent.primary }} />
                    <span className="text-xs font-semibold truncate w-full">
                      Move-Out Notice
                    </span>
                  </motion.button>

                  {tenantPastStays.length > 0 && (
                    <motion.button
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => {
                        setBillingSubTab('history');
                        onChangeTab('billing');
                      }}
                      className="min-h-[76px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 text-left flex flex-col justify-between hover:bg-[var(--bg-elevated)]/60 transition-colors"
                    >
                      <div className="flex items-center justify-between w-full">
                        <History size={20} style={{ color: accent.primary }} />
                        <span className="text-[11px] font-bold text-[var(--text-secondary)] tabular-nums">
                          {tenantPastStays.length}
                        </span>
                      </div>
                      <span className="text-xs font-semibold truncate w-full">
                        Previous Homes
                      </span>
                    </motion.button>
                  )}
                </>
              )}

              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setShowGuestPassModal(true)}
                className="min-h-[76px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 text-left flex flex-col justify-between hover:bg-[var(--bg-elevated)]/60 transition-colors"
              >
                <QrCode size={20} style={{ color: accent.primary }} />
                <span className="text-xs font-semibold truncate w-full">
                  {t(lang, 'preApproveGuest')}
                </span>
              </motion.button>

              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setShowComplaintModal(true)}
                className="min-h-[76px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 text-left flex flex-col justify-between hover:bg-[var(--bg-elevated)]/60 transition-colors"
              >
                <Wrench size={20} style={{ color: accent.primary }} />
                <span className="text-xs font-semibold truncate w-full">
                  {t(lang, 'reportIssue')}
                </span>
              </motion.button>

              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setShowRooftopModal(true)}
                className="min-h-[76px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 text-left flex flex-col justify-between hover:bg-[var(--bg-elevated)]/60 transition-colors"
              >
                <CalendarCheck size={20} style={{ color: accent.primary }} />
                <span className="text-xs font-semibold truncate w-full">
                  {t(lang, 'bookRooftop')}
                </span>
              </motion.button>

              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() =>
                  isTenantAccount && currentTenantBill
                    ? currentTenantBill.status === 'paid'
                      ? onChangeTab('billing')
                      : setPaySheetTenantBill(currentTenantBill)
                    : currentBill.status === 'paid'
                    ? onChangeTab('billing')
                    : setPaySheetBill(currentBill)
                }
                className="min-h-[76px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 text-left flex flex-col justify-between hover:bg-[var(--bg-elevated)]/60 transition-colors"
              >
                <CreditCard size={20} style={{ color: accent.primary }} />
                <span className="text-xs font-semibold truncate w-full">
                  {t(lang, 'payBill')}
                </span>
              </motion.button>

              {/* Long-press SOS Panic Button */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                onPointerDown={startSosHold}
                onPointerUp={cancelSosHold}
                onPointerLeave={cancelSosHold}
                onPointerCancel={cancelSosHold}
                className={`relative min-h-[76px] overflow-hidden rounded-2xl border p-3.5 text-left flex flex-col justify-between select-none transition-colors ${
                  isTenantAccount && tenantPastStays.length > 0
                    ? 'col-span-2 sm:col-span-1'
                    : ''
                } ${
                  sosActive
                    ? 'bg-[#DC2626] text-white border-[#DC2626]'
                    : 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/30'
                }`}
              >
                {sosProgress > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-[#DC2626]/25 transition-none"
                    style={{ width: `${sosProgress}%` }}
                  />
                )}
                <div className="relative z-10 flex items-center justify-between w-full">
                  <ShieldAlert size={20} />
                  {sosProgress > 0 && (
                    <span className="text-[11px] font-bold tabular-nums">
                      {Math.round(sosProgress)}%
                    </span>
                  )}
                </div>
                <span className="relative z-10 text-xs font-bold truncate w-full">
                  {sosActive ? 'SOS Alert Sent' : t(lang, 'sosHold')}
                </span>
              </motion.button>
            </div>
          </section>

          {/* 2-Column Split: Pending Gate Approvals + Live Gate Feed */}
          <div className={`grid grid-cols-1 lg:grid-cols-12 ${gap}`}>
            {/* Incoming Visitor Approval */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-bold">{t(lang, 'incomingApproval')}</h3>
                <button
                  type="button"
                  onClick={() => onChangeTab('gate')}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: accent.primary }}
                >
                  Open Gate Control
                </button>
              </div>

              {pendingVisitors.length === 0 ? (
                <div
                  className={`rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} text-sm text-[var(--text-secondary)] flex items-center gap-3`}
                >
                  <ShieldCheck size={20} className="text-[#16A34A] shrink-0" />
                  <span>
                    {lang === 'bn'
                      ? 'এই মুহূর্তে কোনো অতিথি গেটে অপেক্ষা করছেন না।'
                      : 'No visitors waiting for gate approval right now.'}
                  </span>
                </div>
              ) : (
                pendingVisitors.map((vis) => (
                  <motion.div
                    layout
                    key={vis.id}
                    className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-4 shadow-sm`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedVisitor(vis)}
                      className="w-full flex items-center gap-3.5 text-left"
                    >
                      <img
                        src={vis.photo}
                        alt={vis.name}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 rounded-2xl object-cover shrink-0 border border-[var(--border-hairline)]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-base font-bold truncate">
                            {lang === 'bn' ? vis.nameBn : vis.name}
                          </h4>
                          <span className="text-xs font-semibold text-[#D97706] shrink-0">
                            {vis.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                          {lang === 'bn' ? vis.purposeBn : vis.purpose}
                        </p>
                        <p className="text-xs font-mono-tabular text-[var(--text-secondary)] mt-0.5">
                          {vis.phone} {vis.vehicleNo ? `· ${vis.vehicleNo}` : ''}
                        </p>
                      </div>
                    </button>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateVisitorStatus(vis.id, 'allowed');
                          onToast(`Allowed ${vis.name} to Flat ${vis.flatNumber}`);
                        }}
                        className="min-h-[44px] rounded-xl text-xs font-semibold text-white bg-[#16A34A] hover:opacity-90 active:scale-[0.98] transition-all"
                      >
                        {t(lang, 'allow')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateVisitorStatus(vis.id, 'guard_room');
                          onToast(`Asked guard to hold item/visitor at Guard Room`);
                        }}
                        className="min-h-[44px] rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:opacity-85 active:scale-[0.98] transition-all px-2"
                      >
                        {t(lang, 'leaveAtGuard')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateVisitorStatus(vis.id, 'denied');
                          onToast(`Entry denied for ${vis.name}`);
                        }}
                        className="min-h-[44px] rounded-xl text-xs font-semibold text-[#DC2626] bg-[#DC2626]/10 hover:bg-[#DC2626]/15 active:scale-[0.98] transition-all"
                      >
                        {t(lang, 'deny')}
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Live Gate Activity Feed */}
            <div className="lg:col-span-6 space-y-3">
              <h3 className="text-sm font-bold px-1">{t(lang, 'liveGateActivity')}</h3>
              <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] overflow-hidden">
                {scopedVisitors.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedVisitor(item)}
                    className="w-full min-h-[64px] flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--bg-elevated)]/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
                        {item.type === 'delivery' ? (
                          <Package size={17} style={{ color: accent.primary }} />
                        ) : (
                          <UserCheck size={17} style={{ color: accent.primary }} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {lang === 'bn' ? item.nameBn : item.name}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          {lang === 'bn' ? item.purposeBn : item.purpose} · {item.timestamp}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize shrink-0 ${
                        item.status === 'allowed'
                          ? 'text-[#16A34A]'
                          : item.status === 'denied'
                          ? 'text-[#DC2626]'
                          : 'text-[#D97706]'
                      }`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* BILLING, LEASE, LEAVE NOTICE, COMMUNITY & REVIEWS TAB */}
      {activeTab === 'billing' && (
        <motion.div
          key="res-billing"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-5"
        >
          <div className="space-y-3">
            <div>
              <h2 className="text-xl font-extrabold font-display">
                {billingSubTab === 'bills'
                  ? isTenantAccount
                    ? 'Monthly Rent & Utility Bills'
                    : lang === 'bn'
                    ? 'বিল ও পেমেন্ট হিস্ট্রি'
                    : 'Billing & Payment History'
                  : billingSubTab === 'leave'
                  ? 'House Leave & Move-Out Notice'
                  : billingSubTab === 'history'
                  ? 'Previous Houses & Residency Archive'
                  : billingSubTab === 'reviews'
                  ? 'Owner & Building Service Reviews'
                  : lang === 'bn'
                  ? 'নোটিশ, ভোট ও অভিযোগ'
                  : 'Society Notices, Polls & Tickets'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {managedFlat
                  ? `Flat ${managedFlat.flatNumber} · ${managedFlat.buildingName}`
                  : isTenantAccount
                  ? 'Residency Archive · No Active Flat'
                  : `Flat ${flat.flatNumber} · ${flat.buildingName}`}
              </p>
            </div>

            {/* Uniform Boxed Sub-Navigation — Crisp aligned grid tiles */}
            <div
              className={`grid gap-2 rounded-2xl bg-[var(--bg-surface)] p-2 border border-[var(--border-hairline)] ${
                isTenantAccount
                  ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                  : 'grid-cols-1 sm:grid-cols-3'
              }`}
            >
              {(
                isTenantAccount
                  ? ([
                      { id: 'bills', label: 'Rent & Utilities', icon: CreditCard, spanFull: true },
                      { id: 'leave', label: 'Leave Notice', icon: DoorOpen, spanFull: false },
                      {
                        id: 'history',
                        label: `Previous Homes (${tenantPastStays.length})`,
                        icon: History,
                        spanFull: false,
                      },
                      { id: 'community', label: 'Notices & Tickets', icon: Wrench, spanFull: false },
                      {
                        id: 'reviews',
                        label: `Reviews (${ownerReviews.length})`,
                        icon: ShieldCheck,
                        spanFull: false,
                      },
                    ] as const)
                  : ([
                      { id: 'bills', label: 'Bills & Receipts', icon: CreditCard, spanFull: false },
                      { id: 'community', label: 'Notices & Tickets', icon: Wrench, spanFull: false },
                      {
                        id: 'reviews',
                        label: `Reviews (${ownerReviews.length})`,
                        icon: ShieldCheck,
                        spanFull: false,
                      },
                    ] as const)
              ).map((tab) => {
                const Icon = tab.icon;
                const active = billingSubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBillingSubTab(tab.id)}
                    className={`relative min-h-[44px] rounded-xl px-3.5 text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-colors border ${
                      tab.spanFull
                        ? 'col-span-2 sm:col-span-1 justify-center'
                        : 'justify-start sm:justify-center'
                    } ${
                      active
                        ? 'border-transparent'
                        : 'bg-[var(--bg-elevated)]/65 border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="lease-subtab-pill"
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
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={billingSubTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
          {billingSubTab === 'bills' ? (
            isTenantAccount && !managedFlat ? (
              <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 text-center space-y-3">
                <Building2 size={28} className="mx-auto text-[var(--text-secondary)]" />
                <h3 className="text-base font-bold">No Active Tenancy Assigned</h3>
                <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                  When an owner assigns you to a flat using your email, your current rent and utility bills will appear here automatically. Your previous homes remain saved under Previous Homes.
                </p>
              </div>
            ) : isTenantAccount && managedFlat ? (
              <div className="space-y-4">
                {/* Standing Lease Terms Banner (Strictly Read-Only, Managed by Owner) */}
                <div className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-sm">
                      Flat {managedFlat.flatNumber} Standing Terms
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center gap-1">
                      <Lock size={11} className="shrink-0" />
                      <span>Read-Only · Managed by {managedFlat.ownerName}</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="rounded-2xl bg-[var(--bg-elevated)]/75 p-3">
                      <div className="text-[11px] text-[var(--text-secondary)]">Standing Rent</div>
                      <div className="font-extrabold tabular-nums mt-0.5 text-[#10B981]">
                        {formatBDT(managedFlat.recurringRent, lang)} / mo
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-elevated)]/75 p-3">
                      <div className="text-[11px] text-[var(--text-secondary)]">Service Charge</div>
                      <div className="font-extrabold tabular-nums mt-0.5">
                        {formatBDT(managedFlat.recurringServiceCharge, lang)} / mo
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-elevated)]/75 p-3">
                      <div className="text-[11px] text-[var(--text-secondary)]">Security Deposit</div>
                      <div className="font-extrabold tabular-nums mt-0.5">
                        {formatBDT(managedFlat.securityDeposit ?? managedFlat.recurringRent * 2, lang)}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-elevated)]/75 p-3">
                      <div className="text-[11px] text-[var(--text-secondary)]">Move-Out Policy</div>
                      <div className="font-bold mt-0.5 text-[#EAB364]">
                        {managedFlat.leaveNoticeMonths} Months Notice
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setShowRentHistory((s) => !s)}
                      className="min-h-[38px] rounded-xl bg-[var(--bg-elevated)] px-3 font-bold flex items-center justify-center gap-1.5 hover:opacity-85 whitespace-nowrap"
                    >
                      <History size={13} style={{ color: accent.primary }} />
                      <span>
                        {showRentHistory
                          ? 'Hide Rate History'
                          : `Rent Revision Log (${managedFlat.rentHistory.length})`}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={exportTenantStatementCsv}
                      className="min-h-[38px] rounded-xl bg-[var(--bg-elevated)] px-3 font-bold flex items-center justify-center gap-1.5 hover:opacity-85 whitespace-nowrap"
                    >
                      <Download size={13} style={{ color: accent.primary }} />
                      <span>Export Lease Statement (CSV)</span>
                    </button>
                  </div>

                  {showRentHistory && managedFlat.rentHistory.length > 0 && (
                    <div className="rounded-2xl bg-[var(--bg-elevated)]/70 p-3 space-y-2 text-xs">
                      {managedFlat.rentHistory.map((rev) => (
                        <div
                          key={rev.id}
                          className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2 first:border-0 first:pt-0"
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">{rev.note}</div>
                            <div className="text-[11px] text-[var(--text-secondary)] font-mono-tabular">
                              Effective {rev.date} · Service {formatBDT(rev.serviceCharge, lang)}
                            </div>
                          </div>
                          <div className="font-extrabold tabular-nums shrink-0">
                            {formatBDT(rev.rentAmount, lang)}/mo
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tenant Bills Filter Bar (Status + Date Range + From Start) */}
                <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1">
                    {(
                      [
                        { id: 'all', label: `All (${myTenantBills.length})` },
                        { id: 'paid', label: 'Paid' },
                        { id: 'unpaid', label: 'Due' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setBillStatusFilter(st.id)}
                        className={`min-h-[36px] rounded-lg px-2 text-xs font-bold transition-all whitespace-nowrap ${
                          billStatusFilter === st.id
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
                        From Date
                      </span>
                      <input
                        type="date"
                        value={billDateFrom}
                        onChange={(e) => setBillDateFrom(e.target.value)}
                        aria-label="Bills from date"
                        className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                        To Date
                      </span>
                      <input
                        type="date"
                        value={billDateTo}
                        onChange={(e) => setBillDateTo(e.target.value)}
                        aria-label="Bills to date"
                        className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setBillDateFrom(tenantLeaseStart);
                        setBillDateTo('2027-12-31');
                        onToast(`Showing bills from lease start (${tenantLeaseStart})`);
                      }}
                      className={`min-h-[40px] rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 border whitespace-nowrap transition-all ${
                        billDateFrom === tenantLeaseStart && billDateTo === '2027-12-31'
                          ? 'border-transparent shadow-sm'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                      }`}
                      style={
                        billDateFrom === tenantLeaseStart && billDateTo === '2027-12-31'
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
                        setBillStatusFilter('all');
                        setBillDateFrom('2026-01-01');
                        setBillDateTo('2027-12-31');
                      }}
                      className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <RotateCcw size={13} className="shrink-0" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>

                {/* Tenant Monthly Bills Grid */}
                {filteredMyTenantBills.length === 0 ? (
                  <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 text-center text-xs text-[var(--text-secondary)]">
                    No monthly bills found in this date or status filter. Try clicking From Start or Reset.
                  </div>
                ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {filteredMyTenantBills.map((tb) => {
                    const total = tenantBillTotal(tb);
                    const isPaid = tb.status === 'paid';
                    return (
                      <div
                        key={tb.id}
                        className={`lg:col-span-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col justify-between space-y-4`}
                      >
                        <div>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <p className="text-[var(--text-secondary)] truncate">
                                Flat {tb.flatNumber} · Due {tb.dueDate}
                              </p>
                              <span
                                className={`font-bold shrink-0 whitespace-nowrap ${
                                  isPaid
                                    ? 'text-[#16A34A]'
                                    : !tb.utilitiesFinalized
                                    ? 'text-[#EAB364]'
                                    : 'text-[#D97706]'
                                }`}
                              >
                                {isPaid
                                  ? t(lang, 'paidBadge')
                                  : !tb.utilitiesFinalized
                                  ? 'Pending Elec/Water'
                                  : 'Payment Due'}
                              </span>
                            </div>
                            <h3 className="text-xl font-extrabold font-display whitespace-nowrap">
                              {lang === 'bn' ? tb.monthLabelBn : tb.monthLabel}
                            </h3>
                          </div>

                          <div className="mt-4 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)] text-sm">
                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-[var(--text-secondary)]">House Rent (Auto-Repeating)</span>
                              <span className="font-semibold tabular-nums">{formatBDT(tb.rentAmount, lang)}</span>
                            </div>
                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-[var(--text-secondary)]">Service Charge (Auto-Repeating)</span>
                              <span className="font-semibold tabular-nums">{formatBDT(tb.serviceCharge, lang)}</span>
                            </div>
                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-[var(--text-secondary)]">Gas Bill (Titas)</span>
                              <span className="font-semibold tabular-nums">{formatBDT(tb.gasBill, lang)}</span>
                            </div>
                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-[var(--text-secondary)]">Electricity Bill (DESCO)</span>
                              <span className="font-semibold tabular-nums">
                                {tb.electricityBill !== null ? formatBDT(tb.electricityBill, lang) : 'Pending Owner Input'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-[var(--text-secondary)]">Water Bill (WASA)</span>
                              <span className="font-semibold tabular-nums">
                                {tb.waterBill !== null ? formatBDT(tb.waterBill, lang) : 'Pending Owner Input'}
                              </span>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <span className="text-sm font-semibold text-[var(--text-secondary)]">
                              Total Payable
                            </span>
                            <span className="text-2xl font-extrabold tabular-nums">
                              {formatBDT(total, lang)}
                            </span>
                          </div>
                        </div>

                        {isPaid ? (
                          <div className="space-y-2.5">
                            <div className="rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs flex items-center justify-between">
                              <span className="text-[var(--text-secondary)]">
                                {tb.paymentMethod} · <span className="font-mono-tabular">{tb.transactionId}</span>
                              </span>
                              <span className="text-[#16A34A] font-semibold">Verified</span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setReceiptBill({
                                  id: tb.id,
                                  month: tb.monthLabel,
                                  monthBn: tb.monthLabelBn,
                                  flatNumber: tb.flatNumber,
                                  dueDate: tb.dueDate,
                                  status: 'paid',
                                  paymentMethod: tb.paymentMethod,
                                  transactionId: tb.transactionId,
                                  paidAt: tb.paidAt,
                                  items: [
                                    { id: 'r1', label: 'House Rent', labelBn: 'বাসা ভাড়া', amount: tb.rentAmount },
                                    { id: 'r2', label: 'Service Charge', labelBn: 'সার্ভিস চার্জ', amount: tb.serviceCharge },
                                    { id: 'r3', label: 'Gas (Titas)', labelBn: 'গ্যাস বিল', amount: tb.gasBill },
                                    { id: 'r4', label: 'Electricity (DESCO)', labelBn: 'বিদ্যুৎ বিল', amount: tb.electricityBill ?? 0 },
                                    { id: 'r5', label: 'Water (WASA)', labelBn: 'পানি বিল', amount: tb.waterBill ?? 0 },
                                  ],
                                })
                              }
                              className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] text-xs font-bold flex items-center justify-center gap-2 hover:opacity-85"
                            >
                              <Download size={15} />
                              <span>Download Verified Receipt</span>
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <button
                              type="button"
                              onClick={() => setPaySheetTenantBill(tb)}
                              className="w-full min-h-[48px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                              style={{ backgroundColor: accent.primary, color: btnTextColor }}
                            >
                              <CreditCard size={17} />
                              <span>Pay {formatBDT(total, lang)} Now</span>
                            </button>
                            {tb.utilitiesFinalized && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCmpCategory('Electrical');
                                  setCmpTitle(`Meter query for ${tb.monthLabel} (Flat ${tb.flatNumber})`);
                                  setCmpDesc(
                                    `Requesting meter photo check for DESCO (৳${tb.electricityBill ?? 0}) / WASA (৳${tb.waterBill ?? 0}).`
                                  );
                                  setShowComplaintModal(true);
                                }}
                                className="w-full min-h-[38px] rounded-xl bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5"
                              >
                                <Wrench size={13} />
                                <span>Query Meter Reading</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4">
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1">
                    {(
                      [
                        { id: 'all', label: `All (${bills.length})` },
                        { id: 'paid', label: 'Paid' },
                        { id: 'unpaid', label: 'Due' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setBillStatusFilter(st.id)}
                        className={`min-h-[36px] rounded-lg px-2 text-xs font-bold transition-all whitespace-nowrap ${
                          billStatusFilter === st.id
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {filteredSocietyBills.map((bill) => {
                  const total = bill.items.reduce((sum, i) => sum + i.amount, 0);
                  const isPaid = bill.status === 'paid';
                  return (
                    <div
                      key={bill.id}
                      className={`lg:col-span-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col justify-between space-y-4`}
                    >
                      <div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <p className="text-[var(--text-secondary)] truncate">
                              Flat {bill.flatNumber} · Due {bill.dueDate}
                            </p>
                            <span
                              className={`font-bold shrink-0 whitespace-nowrap ${
                                isPaid ? 'text-[#16A34A]' : 'text-[#FCA311]'
                              }`}
                            >
                              {isPaid ? t(lang, 'paidBadge') : 'Payment Due'}
                            </span>
                          </div>
                          <h3 className="text-xl font-extrabold font-display whitespace-nowrap">
                            {lang === 'bn' ? bill.monthBn : bill.month}
                          </h3>
                        </div>

                        <div className="mt-4 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                          {bill.items.map((item) => (
                            <div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                              <span className="text-[var(--text-secondary)]">
                                {lang === 'bn' ? item.labelBn : item.label}
                              </span>
                              <span className="font-semibold tabular-nums">
                                {formatBDT(item.amount, lang)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-sm font-semibold text-[var(--text-secondary)]">
                            {lang === 'bn' ? 'সর্বমোট' : 'Total Payable'}
                          </span>
                          <span className="text-2xl font-extrabold tabular-nums">
                            {formatBDT(total, lang)}
                          </span>
                        </div>
                      </div>

                      {isPaid ? (
                        <div className="space-y-2.5">
                          <div className="rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs flex items-center justify-between">
                            <span className="text-[var(--text-secondary)]">
                              {bill.paymentMethod} · <span className="font-mono-tabular">{bill.transactionId}</span>
                            </span>
                            <span className="text-[#16A34A] font-semibold">Verified</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setReceiptBill(bill)}
                            className="w-full min-h-[46px] rounded-xl bg-[var(--bg-elevated)] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-85 transition-opacity"
                          >
                            <Download size={16} />
                            <span>{t(lang, 'downloadReceipt')}</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPaySheetBill(bill)}
                          className="w-full min-h-[48px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                          style={{ backgroundColor: accent.primary, color: btnTextColor }}
                        >
                          <CreditCard size={17} />
                          <span>{t(lang, 'payNow')} (bKash / Nagad / Rocket / Card)</span>
                        </button>
                      )}
                    </div>
                  );
                })}
                </div>
              </div>
            )
          ) : billingSubTab === 'leave' && isTenantAccount && managedFlat ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Policy & Due Status Card */}
              <div className={`lg:col-span-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-4`}>
                <div className="flex items-center gap-2.5">
                  <DoorOpen size={20} style={{ color: accent.primary }} />
                  <h3 className="text-base font-extrabold font-display">
                    Flat {managedFlat.flatNumber} Leave Policy
                  </h3>
                </div>

                <div className="rounded-2xl bg-[var(--bg-elevated)] p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">Notice Requirement</span>
                    <span className="font-bold text-[#EAB364]">
                      Minimum {requiredNoticeMonths} Months Prior
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">Earliest Eligible Move-Out</span>
                    <span className="font-mono-tabular font-bold">{minMoveOutDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">Pending Dues</span>
                    <span
                      className={`font-extrabold tabular-nums ${
                        unpaidTenantTotal > 0 ? 'text-[#EF4444]' : 'text-[#16A34A]'
                      }`}
                    >
                      {formatBDT(unpaidTenantTotal, lang)}
                    </span>
                  </div>
                </div>

                {unpaidTenantTotal > 0 ? (
                  <div className="rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/30 p-4 space-y-3 text-xs">
                    <div className="flex items-start gap-2.5 text-[#EF4444] font-bold">
                      <Lock size={16} className="shrink-0 mt-0.5" />
                      <span>
                        You cannot apply for house leave while {formatBDT(unpaidTenantTotal, lang)} in dues remain unpaid.
                      </span>
                    </div>
                    {unpaidTenantBills[0] && (
                      <button
                        type="button"
                        onClick={() => setPaySheetTenantBill(unpaidTenantBills[0])}
                        className="w-full min-h-[42px] rounded-xl text-xs font-extrabold"
                        style={{ backgroundColor: accent.primary, color: btnTextColor }}
                      >
                        Clear Due Payment Now ({formatBDT(tenantBillTotal(unpaidTenantBills[0]), lang)})
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#16A34A]/10 border border-[#16A34A]/30 p-3.5 text-xs font-semibold text-[#16A34A] flex items-center gap-2">
                    <ShieldCheck size={16} className="shrink-0" />
                    <span>All dues cleared! You are eligible to submit a move-out notice.</span>
                  </div>
                )}
              </div>

              {/* Leave Notice Submission / Status */}
              <div className={`lg:col-span-7 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-4`}>
                {myLeaveNotice ? (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Submitted {myLeaveNotice.requestedAt}
                        </p>
                        <h4 className="text-lg font-extrabold font-display mt-0.5">
                          Move-Out Notice Sent to {managedFlat.ownerName}
                        </h4>
                      </div>
                      <span className="text-xs font-bold uppercase text-[#10B981]">
                        {myLeaveNotice.status}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[var(--bg-elevated)] p-4 text-xs space-y-1.5">
                      <div>
                        Intended Move-Out Date:{' '}
                        <strong className="font-mono-tabular">{myLeaveNotice.intendedMoveOutDate}</strong>
                      </div>
                      <div>Reason: {myLeaveNotice.reason}</div>
                    </div>

                    <div className="rounded-2xl bg-[#10B981]/10 border border-[#10B981]/25 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs">
                        <div className="font-bold">Rate Owner & Building Service</div>
                        <div className="text-[var(--text-secondary)]">
                          Share your honest experience for future tenants
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBillingSubTab('reviews')}
                        className="min-h-[40px] rounded-xl px-4 text-xs font-extrabold"
                        style={{ backgroundColor: accent.primary, color: btnTextColor }}
                      >
                        Leave Review
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleLeaveSubmit} className="space-y-4 text-xs">
                    <h4 className="text-base font-bold">Notify Owner About House Leave</h4>

                    <label className="block space-y-1.5">
                      <span className="font-semibold text-[var(--text-secondary)]">
                        Intended Move-Out Date (min {requiredNoticeMonths} months from today)
                      </span>
                      <input
                        type="date"
                        required
                        min={minMoveOutDate}
                        value={moveOutDate}
                        onChange={(e) => setMoveOutDate(e.target.value)}
                        disabled={unpaidTenantTotal > 0}
                        className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm font-mono-tabular outline-none border border-[var(--border-hairline)] disabled:opacity-50"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="font-semibold text-[var(--text-secondary)]">
                        Reason / Handover Notes for Owner
                      </span>
                      <textarea
                        rows={3}
                        value={leaveReason}
                        onChange={(e) => setLeaveReason(e.target.value)}
                        disabled={unpaidTenantTotal > 0}
                        placeholder="e.g. Moving closer to office in Gulshan, requesting deposit settlement on handover..."
                        className="w-full rounded-xl bg-[var(--bg-elevated)] p-3.5 text-sm outline-none border border-[var(--border-hairline)] disabled:opacity-50"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={unpaidTenantTotal > 0}
                      className="w-full min-h-[48px] rounded-xl text-sm font-extrabold disabled:opacity-40"
                      style={{ backgroundColor: accent.primary, color: btnTextColor }}
                    >
                      {unpaidTenantTotal > 0
                        ? 'Pay Dues First to Unlock Leave Application'
                        : 'Send Leave Notice to Owner'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          ) : billingSubTab === 'history' && isTenantAccount ? (
            <div className="space-y-4">
              {managedFlat && (
                <div className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-wrap items-center justify-between gap-3`}>
                  <div>
                    <div className="text-xs font-bold text-[#10B981]">Current Residence (Active Home)</div>
                    <h3 className="text-lg font-extrabold font-display mt-0.5">
                      Flat {managedFlat.flatNumber} · {managedFlat.buildingName}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Owner: {managedFlat.ownerName} · Moved in {managedFlat.tenant?.moveInDate} · Rent {formatBDT(managedFlat.recurringRent, lang)}/mo
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#16A34A]">Currently Living Here</span>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <h3 className="text-sm font-bold">
                    Previous Houses ({filteredPastStays.length})
                  </h3>
                </div>

                {/* Previous Homes Date Filter */}
                {tenantPastStays.length > 0 && (
                  <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs items-end">
                    <label className="space-y-1">
                      <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                        From Date
                      </span>
                      <input
                        type="date"
                        value={historyDateFrom}
                        onChange={(e) => setHistoryDateFrom(e.target.value)}
                        aria-label="Residency history from date"
                        className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                        To Date
                      </span>
                      <input
                        type="date"
                        value={historyDateTo}
                        onChange={(e) => setHistoryDateTo(e.target.value)}
                        aria-label="Residency history to date"
                        className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setHistoryDateFrom(earliestPastStayStart);
                        setHistoryDateTo('2027-12-31');
                        onToast(`Showing residency timeline from first move-in (${earliestPastStayStart})`);
                      }}
                      className={`min-h-[40px] rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 border whitespace-nowrap transition-all ${
                        historyDateFrom === earliestPastStayStart && historyDateTo === '2027-12-31'
                          ? 'border-transparent shadow-sm'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                      }`}
                      style={
                        historyDateFrom === earliestPastStayStart && historyDateTo === '2027-12-31'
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
                        setHistoryDateFrom('2020-01-01');
                        setHistoryDateTo('2027-12-31');
                      }}
                      className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <RotateCcw size={13} className="shrink-0" />
                      <span>Reset</span>
                    </button>
                  </div>
                )}

                {filteredPastStays.length === 0 ? (
                  <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 text-center space-y-2">
                    <History size={24} className="mx-auto text-[var(--text-secondary)]" />
                    <p className="text-sm font-bold">
                      {tenantPastStays.length === 0
                        ? 'No Previous House Moves Recorded'
                        : 'No Past Stays in Selected Date Range'}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {tenantPastStays.length === 0
                        ? 'Whenever you move out of a flat and settle into a new home, your past flat details will be preserved here automatically.'
                        : 'Adjust the From/To dates or click From Start to view your complete residency history.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredPastStays.map((stay, idx) => (
                      <motion.div
                        key={stay.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: idx * 0.05 }}
                        className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              {stay.area} · {stay.moveInDate} to {stay.moveOutDate}
                            </div>
                            <h4 className="text-base font-extrabold font-display mt-0.5">
                              Flat {stay.flatNumber} · {stay.buildingName}
                            </h4>
                          </div>
                          <span
                            className={`text-xs font-bold shrink-0 ${
                              stay.duesCleared ? 'text-[#16A34A]' : 'text-[#EF4444]'
                            }`}
                          >
                            {stay.duesCleared ? 'Dues Cleared' : 'Unpaid Flag'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                          <div className="rounded-2xl bg-[var(--bg-elevated)] p-2.5">
                            <div className="text-[11px] text-[var(--text-secondary)]">Duration</div>
                            <div className="font-bold tabular-nums mt-0.5">
                              {stay.durationMonths} months
                            </div>
                          </div>
                          <div className="rounded-2xl bg-[var(--bg-elevated)] p-2.5">
                            <div className="text-[11px] text-[var(--text-secondary)]">Rent Paid</div>
                            <div className="font-bold tabular-nums mt-0.5">
                              {formatBDT(stay.monthlyRent, lang)}
                            </div>
                          </div>
                          <div className="col-span-2 sm:col-span-1 rounded-2xl bg-[var(--bg-elevated)] p-2.5">
                            <div className="text-[11px] text-[var(--text-secondary)]">Owner</div>
                            <div className="font-bold mt-0.5">{stay.ownerName}</div>
                          </div>
                        </div>

                        {stay.leaveReason && (
                          <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)]/60 rounded-xl p-3">
                            Move-out note: {stay.leaveReason}
                          </p>
                        )}
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : billingSubTab === 'reviews' ? (
            <ReviewsSection
              reviews={ownerReviews}
              accent={accent}
              canWriteReview={Boolean(isTenantAccount && myLeaveNotice)}
              defaultFlatNumber={managedFlat?.flatNumber ?? flat.flatNumber}
              defaultTenantName={residentNameOverride || managedFlat?.tenant?.name || flat.residentName}
              defaultOwnerName={managedFlat?.ownerName ?? 'Tariq Hasan'}
              leaseStartDate={tenantLeaseStart}
              onSubmitReview={onSubmitReview}
              onToast={onToast}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Notices & Polls */}
              <div className="lg:col-span-6 space-y-5">
                <div className="space-y-3">
                  <h3 className="text-sm font-bold px-1">{t(lang, 'notices')}</h3>
                  {notices.map((notice) => (
                    <button
                      key={notice.id}
                      type="button"
                      onClick={() => setSelectedNotice(notice)}
                      className={`w-full text-left rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} hover:bg-[var(--bg-elevated)]/40 transition-colors space-y-1.5`}
                    >
                      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>
                          {notice.pinned ? 'Pinned · ' : ''}
                          {lang === 'bn' ? notice.categoryBn : notice.category} · {notice.date}
                        </span>
                        <ChevronRight size={15} />
                      </div>
                      <h4 className="text-base font-bold">
                        {lang === 'bn' ? notice.titleBn : notice.title}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                        {lang === 'bn' ? notice.bodyBn : notice.body}
                      </p>
                    </button>
                  ))}
                </div>

                {/* Live Society Polls */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold px-1">{t(lang, 'polls')}</h3>
                  {polls.map((poll) => {
                    const totalVotes = poll.options.reduce((s, o) => s + o.votes, 0);
                    return (
                      <div
                        key={poll.id}
                        className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3.5`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-bold leading-snug">
                            {lang === 'bn' ? poll.questionBn : poll.question}
                          </h4>
                          <span className="text-xs text-[var(--text-secondary)] shrink-0">
                            {poll.closesAt}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {poll.options.map((opt) => {
                            const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                            const chosen = poll.votedOptionId === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  onVotePoll(poll.id, opt.id);
                                  onToast(lang === 'bn' ? 'আপনার ভোট গৃহীত হয়েছে' : 'Vote recorded');
                                }}
                                className={`relative w-full min-h-[44px] overflow-hidden rounded-xl border text-left px-3.5 py-2.5 transition-colors ${
                                  chosen
                                    ? 'border-[#FCA311]'
                                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]/40'
                                }`}
                              >
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${pct}%` }}
                                  transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                                  className="absolute inset-y-0 left-0 opacity-20"
                                  style={{ backgroundColor: accent.primary }}
                                />
                                <div className="relative z-10 flex items-center justify-between gap-2 text-xs font-semibold">
                                  <span className="flex items-center gap-2">
                                    {chosen && <CheckCircle2 size={14} style={{ color: accent.primary }} />}
                                    {lang === 'bn' ? opt.labelBn : opt.label}
                                  </span>
                                  <span className="tabular-nums text-[var(--text-secondary)]">
                                    {pct}% ({opt.votes})
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Complaints & Status Timeline */}
              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-bold">{t(lang, 'complaints')}</h3>
                  <button
                    type="button"
                    onClick={() => setShowComplaintModal(true)}
                    className="min-h-[38px] rounded-xl px-3 text-xs font-bold flex items-center gap-1.5"
                    style={{ backgroundColor: accent.primary, color: btnTextColor }}
                  >
                    <Plus size={14} />
                    <span>{t(lang, 'reportIssue')}</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {complaints.map((ticket) => {
                    const steps = ['Submitted', 'Assigned', 'Resolved'] as const;
                    const activeIdx = steps.indexOf(ticket.status);
                    return (
                      <div
                        key={ticket.id}
                        className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {ticket.category} · {ticket.createdAt}
                            </p>
                            <h4 className="text-sm font-bold mt-0.5">
                              {lang === 'bn' ? ticket.titleBn : ticket.title}
                            </h4>
                          </div>
                          <span
                            className={`text-xs font-bold shrink-0 ${
                              ticket.status === 'Resolved' ? 'text-[#16A34A]' : 'text-[#FCA311]'
                            }`}
                          >
                            {ticket.status}
                          </span>
                        </div>

                        <p className="text-xs text-[var(--text-secondary)]">{ticket.description}</p>

                        <div className="pt-1 grid grid-cols-3 gap-2">
                          {steps.map((st, idx) => {
                            const completed = idx <= activeIdx;
                            return (
                              <div key={st} className="space-y-1.5">
                                <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: completed ? '100%' : '0%' }}
                                    transition={{ duration: 0.4, delay: idx * 0.1 }}
                                    className="h-full rounded-full"
                                    style={{
                                      backgroundColor:
                                        ticket.status === 'Resolved' ? '#16A34A' : accent.primary,
                                    }}
                                  />
                                </div>
                                <p
                                  className={`text-[11px] font-semibold ${
                                    completed ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                                  }`}
                                >
                                  {st}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        <p className="text-xs text-[var(--text-secondary)]">
                          Assigned: {ticket.assignedTo}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}

      {/* GATE & VISITORS + DOMESTIC HELP TAB */}
      {activeTab === 'gate' && (
        <motion.div
          key="res-gate"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          {/* Pre-Approve QR Guest Passes */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold">Pre-Approved QR Guest Passes</h3>
              <button
                type="button"
                onClick={() => setShowGuestPassModal(true)}
                className="min-h-[38px] rounded-xl px-3 text-xs font-semibold text-white flex items-center gap-1.5"
                style={{ backgroundColor: accent.primary }}
              >
                <Plus size={14} />
                <span>{t(lang, 'createQrPass')}</span>
              </button>
            </div>

            <div className="space-y-3">
              {scopedGuestPasses.map((pass) => (
                <div
                  key={pass.id}
                  className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex items-center justify-between gap-4`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-semibold text-[#16A34A]">
                      {pass.validDate} · {pass.timeWindow}
                    </div>
                    <h4 className="text-base font-bold truncate">{pass.guestName}</h4>
                    <p className="text-xs text-[var(--text-secondary)]">{pass.phone}</p>
                    <div className="pt-1 flex items-center gap-2">
                      <span className="text-xs font-mono-tabular font-semibold">
                        {pass.passCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(pass.passCode);
                          onToast(`Copied pass code ${pass.passCode}`);
                        }}
                        className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:opacity-80"
                        aria-label="Copy pass code"
                      >
                        <Copy size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <QrCodeMatrix value={pass.passCode} size={108} accentColor={accent.primary} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Domestic Help & Driver Tracker */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold">{t(lang, 'domesticHelp')}</h3>
              <button
                type="button"
                onClick={() => setShowAddStaffModal(true)}
                className="min-h-[38px] rounded-xl px-3 text-xs font-semibold bg-[var(--bg-elevated)] flex items-center gap-1.5"
              >
                <UserPlus size={14} />
                <span>Add Staff</span>
              </button>
            </div>

            <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] overflow-hidden">
              {scopedStaff.map((person) => (
                <div key={person.id} className={`${pad} space-y-3`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold">
                        {lang === 'bn' ? person.nameBn : person.name}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {lang === 'bn' ? person.roleBn : person.role} · {person.lastActivity}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold shrink-0 ${
                        person.isInside ? 'text-[#16A34A]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {person.isInside ? t(lang, 'insideNow') : t(lang, 'checkedOut')}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={person.notifyEntry}
                          onChange={() => onToggleStaffNotify(person.id, 'notifyEntry')}
                          style={{ accentColor: accent.primary }}
                          className="h-4 w-4 rounded"
                        />
                        <span>Entry Alert</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={person.notifyExit}
                          onChange={() => onToggleStaffNotify(person.id, 'notifyExit')}
                          style={{ accentColor: accent.primary }}
                          className="h-4 w-4 rounded"
                        />
                        <span>Exit Alert</span>
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToast(`Calling ${person.name} (${person.phone})`)}
                      className="min-h-[36px] flex items-center gap-1.5 px-2.5 rounded-lg bg-[var(--bg-elevated)] font-semibold"
                    >
                      <Phone size={13} />
                      <span>Call</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* COMMUNITY TAB: NOTICES, POLLS & COMPLAINTS */}
      {activeTab === 'community' && (
        <motion.div
          key="res-community"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          {/* Notices & Polls */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-3">
              <h3 className="text-sm font-bold px-1">{t(lang, 'notices')}</h3>
              {notices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => setSelectedNotice(notice)}
                  className={`w-full text-left rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} hover:bg-[var(--bg-elevated)]/40 transition-colors space-y-1.5`}
                >
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>
                      {notice.pinned ? 'Pinned · ' : ''}
                      {lang === 'bn' ? notice.categoryBn : notice.category} · {notice.date}
                    </span>
                    <ChevronRight size={15} />
                  </div>
                  <h4 className="text-base font-bold">
                    {lang === 'bn' ? notice.titleBn : notice.title}
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                    {lang === 'bn' ? notice.bodyBn : notice.body}
                  </p>
                </button>
              ))}
            </div>

            {/* Live Society Polls */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold px-1">{t(lang, 'polls')}</h3>
              {polls.map((poll) => {
                const totalVotes = poll.options.reduce((s, o) => s + o.votes, 0);
                return (
                  <div
                    key={poll.id}
                    className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3.5`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold leading-snug">
                        {lang === 'bn' ? poll.questionBn : poll.question}
                      </h4>
                      <span className="text-xs text-[var(--text-secondary)] shrink-0">
                        {poll.closesAt}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {poll.options.map((opt) => {
                        const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                        const chosen = poll.votedOptionId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              onVotePoll(poll.id, opt.id);
                              onToast(lang === 'bn' ? 'আপনার ভোট গৃহীত হয়েছে' : 'Vote recorded');
                            }}
                            className={`relative w-full min-h-[44px] overflow-hidden rounded-xl border text-left px-3.5 py-2.5 transition-colors ${
                              chosen
                                ? 'border-[#0D6E5E]'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]/40'
                            }`}
                          >
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                              className="absolute inset-y-0 left-0 opacity-15"
                              style={{ backgroundColor: accent.primary }}
                            />
                            <div className="relative z-10 flex items-center justify-between gap-2 text-xs font-semibold">
                              <span className="flex items-center gap-2">
                                {chosen && <CheckCircle2 size={14} style={{ color: accent.primary }} />}
                                {lang === 'bn' ? opt.labelBn : opt.label}
                              </span>
                              <span className="tabular-nums text-[var(--text-secondary)]">
                                {pct}% ({opt.votes})
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Complaints & Status Timeline */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold">{t(lang, 'complaints')}</h3>
              <button
                type="button"
                onClick={() => setShowComplaintModal(true)}
                className="min-h-[38px] rounded-xl px-3 text-xs font-semibold text-white flex items-center gap-1.5"
                style={{ backgroundColor: accent.primary }}
              >
                <Plus size={14} />
                <span>{t(lang, 'reportIssue')}</span>
              </button>
            </div>

            <div className="space-y-3">
              {complaints.map((ticket) => {
                const steps = ['Submitted', 'Assigned', 'Resolved'] as const;
                const activeIdx = steps.indexOf(ticket.status);
                return (
                  <div
                    key={ticket.id}
                    className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {ticket.category} · {ticket.createdAt}
                        </p>
                        <h4 className="text-sm font-bold mt-0.5">
                          {lang === 'bn' ? ticket.titleBn : ticket.title}
                        </h4>
                      </div>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          ticket.status === 'Resolved' ? 'text-[#16A34A]' : 'text-[#D97706]'
                        }`}
                      >
                        {ticket.status}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)]">{ticket.description}</p>

                    {/* Animated 3-Step Timeline */}
                    <div className="pt-1 grid grid-cols-3 gap-2">
                      {steps.map((st, idx) => {
                        const completed = idx <= activeIdx;
                        return (
                          <div key={st} className="space-y-1.5">
                            <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: completed ? '100%' : '0%' }}
                                transition={{ duration: 0.4, delay: idx * 0.1 }}
                                className="h-full rounded-full"
                                style={{
                                  backgroundColor:
                                    ticket.status === 'Resolved' ? '#16A34A' : accent.primary,
                                }}
                              />
                            </div>
                            <p
                              className={`text-[11px] font-semibold ${
                                completed ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {st}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-xs text-[var(--text-secondary)]">
                      Assigned: {ticket.assignedTo}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}

      {/* MODALS & BOTTOM SHEETS */}
      {/* Visitor Detail Sheet */}
      <AnimatePresence>
        {selectedVisitor && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedVisitor(null)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: 40, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-[var(--bg-surface)] p-5 border border-[var(--border-hairline)] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Gate Entry Details</h3>
                <button
                  type="button"
                  onClick={() => setSelectedVisitor(null)}
                  aria-label="Return"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[var(--bg-elevated)]"
                >
                  <ArrowLeft size={17} />
                </button>
              </div>
              <div className="flex items-center gap-4">
                <img
                  src={selectedVisitor.photo}
                  alt={selectedVisitor.name}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-2xl object-cover"
                />
                <div>
                  <h4 className="text-lg font-bold">
                    {lang === 'bn' ? selectedVisitor.nameBn : selectedVisitor.name}
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {lang === 'bn' ? selectedVisitor.purposeBn : selectedVisitor.purpose}
                  </p>
                  <p className="text-xs font-mono-tabular mt-1">{selectedVisitor.phone}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateVisitorStatus(selectedVisitor.id, 'allowed');
                    setSelectedVisitor(null);
                    onToast(`Allowed ${selectedVisitor.name}`);
                  }}
                  className="min-h-[44px] rounded-xl text-xs font-semibold text-white bg-[#16A34A]"
                >
                  {t(lang, 'allow')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateVisitorStatus(selectedVisitor.id, 'guard_room');
                    setSelectedVisitor(null);
                    onToast(`Hold at Guard Room`);
                  }}
                  className="min-h-[44px] rounded-xl text-xs font-semibold bg-[var(--bg-elevated)]"
                >
                  {t(lang, 'leaveAtGuard')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateVisitorStatus(selectedVisitor.id, 'denied');
                    setSelectedVisitor(null);
                    onToast(`Denied ${selectedVisitor.name}`);
                  }}
                  className="min-h-[44px] rounded-xl text-xs font-semibold text-[#DC2626] bg-[#DC2626]/10"
                >
                  {t(lang, 'deny')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Notice Reader Modal */}
      <AnimatePresence>
        {selectedNotice && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedNotice(null)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: 30, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 30, opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-lg rounded-3xl bg-[var(--bg-surface)] p-6 border border-[var(--border-hairline)] shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {lang === 'bn' ? selectedNotice.categoryBn : selectedNotice.category} ·{' '}
                    {selectedNotice.date}
                  </p>
                  <h3 className="text-lg font-bold mt-1">
                    {lang === 'bn' ? selectedNotice.titleBn : selectedNotice.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNotice(null)}
                  aria-label="Return"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[var(--bg-elevated)]"
                >
                  <ArrowLeft size={17} />
                </button>
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {lang === 'bn' ? selectedNotice.bodyBn : selectedNotice.body}
              </p>
              <p className="text-xs font-semibold pt-2 border-t border-[var(--border-hairline)]">
                {selectedNotice.author}
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Pay Now Bottom Sheet (Supports both Society & Tenant Rent+Utility Bills) */}
      <AnimatePresence>
        {(paySheetBill || paySheetTenantBill) && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setPaySheetBill(null);
                setPaySheetTenantBill(null);
              }}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-[var(--bg-surface)] p-6 border border-[var(--border-hairline)] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">
                    {paySheetTenantBill ? 'Pay Rent & Utility Bill' : 'Pay Society Bill'}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Flat {(paySheetTenantBill ?? paySheetBill)!.flatNumber} ·{' '}
                    {paySheetTenantBill ? paySheetTenantBill.monthLabel : paySheetBill!.month}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPaySheetBill(null);
                    setPaySheetTenantBill(null);
                  }}
                  aria-label="Return"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[var(--bg-elevated)]"
                >
                  <ArrowLeft size={17} />
                </button>
              </div>

              <div className="rounded-2xl bg-[var(--bg-elevated)] p-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  Total Payable
                </span>
                <span className="text-2xl font-extrabold tabular-nums">
                  {formatBDT(
                    paySheetTenantBill
                      ? tenantBillTotal(paySheetTenantBill)
                      : paySheetBill!.items.reduce((s, i) => s + i.amount, 0),
                    lang
                  )}
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  Select Bangladesh Payment Method
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'bKash', desc: 'Instant MFS' },
                      { id: 'Nagad', desc: 'Zero Fee' },
                      { id: 'Rocket', desc: 'DBBL Mobile' },
                      { id: 'Card', desc: 'Visa / Master' },
                      { id: 'Bank Receipt', desc: 'Upload Cash/Slip' },
                    ] as const
                  ).map((m) => {
                    const selected = payMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPayMethod(m.id)}
                        className={`min-h-[48px] rounded-xl px-3 py-2 text-left border transition-all ${
                          m.id === 'Bank Receipt' ? 'col-span-2' : ''
                        } ${
                          selected
                            ? 'border-transparent'
                            : 'bg-[var(--bg-elevated)] border-transparent'
                        }`}
                        style={
                          selected
                            ? { backgroundColor: accent.primary, color: btnTextColor }
                            : undefined
                        }
                      >
                        <div className="text-xs font-bold flex items-center justify-between">
                          <span>{m.id}</span>
                          {m.id === 'Bank Receipt' && <FileUp size={14} />}
                        </div>
                        <div className="text-[11px] opacity-80">{m.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {payMethod === 'Bank Receipt' && (
                <input
                  type="text"
                  value={payRefInput}
                  onChange={(e) => setPayRefInput(e.target.value)}
                  placeholder="Enter Bank Deposit Slip / Receipt No."
                  className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
                />
              )}

              <button
                type="button"
                disabled={isProcessingPay}
                onClick={handleConfirmPayment}
                className="w-full min-h-[48px] rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 disabled:opacity-60"
                style={{ backgroundColor: accent.primary, color: btnTextColor }}
              >
                {isProcessingPay
                  ? 'Verifying with Gateway...'
                  : `Confirm ${payMethod} Payment`}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Stamped Digital PDF-Style Receipt Modal */}
      <AnimatePresence>
        {receiptBill && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReceiptBill(null)}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-white text-[#10201C] p-6 shadow-2xl space-y-4 border border-black/10"
            >
              <div className="flex items-start justify-between border-b border-dashed border-black/15 pb-4">
                <div>
                  <h3 className="text-lg font-extrabold text-[#0D6E5E]">
                    Greenview Heights Society
                  </h3>
                  <p className="text-xs text-slate-600">
                    Dhanmondi Road 9/A, Dhaka 1209 · Digital Receipt
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptBill(null)}
                  aria-label="Return"
                  className="p-2 rounded-lg bg-slate-100 text-slate-700"
                >
                  <ArrowLeft size={16} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">Resident</span>
                  <div className="font-bold">
                    {residentNameOverride || flat.residentName} (Flat {receiptBill.flatNumber})
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Billing Cycle</span>
                  <div className="font-bold">{receiptBill.month}</div>
                </div>
                <div>
                  <span className="text-slate-500">Payment Channel</span>
                  <div className="font-bold">{receiptBill.paymentMethod}</div>
                </div>
                <div>
                  <span className="text-slate-500">Transaction ID</span>
                  <div className="font-mono-tabular font-bold">{receiptBill.transactionId}</div>
                </div>
              </div>

              <div className="border-y border-dashed border-black/15 py-3 space-y-1.5 text-xs">
                {receiptBill.items.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span>{item.label}</span>
                    <span className="font-semibold tabular-nums">
                      ৳{item.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500">Total Paid</div>
                  <div className="text-2xl font-extrabold tabular-nums text-[#0D6E5E]">
                    ৳{receiptBill.items.reduce((s, i) => s + i.amount, 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="rounded-xl border-2 border-[#16A34A] px-3 py-1.5 text-center">
                  <div className="text-[11px] font-extrabold text-[#16A34A] tracking-wider">
                    PAID & VERIFIED
                  </div>
                  <div className="text-[10px] font-semibold text-slate-600">
                    Thikana · Powered by Octesy
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onToast('Receipt downloaded as PDF');
                  setReceiptBill(null);
                }}
                className="w-full min-h-[44px] rounded-xl bg-[#0D6E5E] text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                <Download size={15} />
                <span>Save / Share Receipt PDF</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Pre-Approve Guest Pass Modal */}
      <AnimatePresence>
        {showGuestPassModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowGuestPassModal(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleCreatePass}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-[var(--bg-surface)] p-6 border border-[var(--border-hairline)] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">{t(lang, 'createQrPass')}</h3>
                <button
                  type="button"
                  onClick={() => setShowGuestPassModal(false)}
                  aria-label="Return"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[var(--bg-elevated)]"
                >
                  <ArrowLeft size={17} />
                </button>
              </div>
              <input
                required
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Guest Full Name (e.g. Imran Hossain)"
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
              />
              <input
                type="tel"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="Phone (+880 17...)"
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
              />
              <input
                type="text"
                value={guestWindow}
                onChange={(e) => setGuestWindow(e.target.value)}
                placeholder="Time Window"
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
              />
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: accent.primary }}
              >
                Generate & Share QR Pass
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Complaint Modal */}
      <AnimatePresence>
        {showComplaintModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowComplaintModal(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSubmitComplaint}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-[var(--bg-surface)] p-6 border border-[var(--border-hairline)] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">{t(lang, 'reportIssue')}</h3>
                <button
                  type="button"
                  onClick={() => setShowComplaintModal(false)}
                  aria-label="Return"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[var(--bg-elevated)]"
                >
                  <ArrowLeft size={17} />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(['Lift', 'Water', 'Electrical', 'Security'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCmpCategory(cat)}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold whitespace-nowrap ${
                      cmpCategory === cat
                        ? ''
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                    style={
                      cmpCategory === cat
                        ? { backgroundColor: accent.primary, color: btnTextColor }
                        : undefined
                    }
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <input
                required
                type="text"
                value={cmpTitle}
                onChange={(e) => setCmpTitle(e.target.value)}
                placeholder="Issue summary (e.g. Intercom buzzer mute)"
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
              />
              <textarea
                rows={3}
                value={cmpDesc}
                onChange={(e) => setCmpDesc(e.target.value)}
                placeholder="Details for caretaker..."
                className="w-full rounded-xl bg-[var(--bg-elevated)] p-3.5 text-sm outline-none border border-[var(--border-hairline)]"
              />
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={cmpPhoto}
                  onChange={(e) => setCmpPhoto(e.target.checked)}
                  style={{ accentColor: accent.primary }}
                  className="h-4 w-4"
                />
                <Camera size={14} />
                <span>Attach camera snapshot</span>
              </label>
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: accent.primary }}
              >
                Submit Maintenance Ticket
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Book Rooftop Modal */}
      <AnimatePresence>
        {showRooftopModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRooftopModal(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-[var(--bg-surface)] p-6 border border-[var(--border-hairline)] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Book Rooftop Community Space</h3>
                <button
                  type="button"
                  onClick={() => setShowRooftopModal(false)}
                  aria-label="Return"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[var(--bg-elevated)]"
                >
                  <ArrowLeft size={17} />
                </button>
              </div>
              <input
                type="date"
                value={rooftopDate}
                onChange={(e) => setRooftopDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
              />
              <div className="grid grid-cols-2 gap-2">
                {['Afternoon (1 PM – 4 PM)', 'Evening (5 PM – 10 PM)'].map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setRooftopSlot(slot)}
                    className={`min-h-[44px] rounded-xl px-3 text-xs font-semibold ${
                      rooftopSlot === slot
                        ? 'text-white'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                    style={rooftopSlot === slot ? { backgroundColor: accent.primary } : undefined}
                  >
                    {slot}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowRooftopModal(false);
                  onToast(`Rooftop booked for ${rooftopDate} (${rooftopSlot})`);
                }}
                className="w-full min-h-[46px] rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: accent.primary }}
              >
                Confirm Rooftop Reservation
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Domestic Staff Modal */}
      <AnimatePresence>
        {showAddStaffModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddStaffModal(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleAddStaff}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-[var(--bg-surface)] p-6 border border-[var(--border-hairline)] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Register Domestic Help / Driver</h3>
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(false)}
                  aria-label="Return"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[var(--bg-elevated)]"
                >
                  <ArrowLeft size={17} />
                </button>
              </div>
              <input
                required
                type="text"
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                placeholder="Full Name"
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
              />
              <select
                value={newStaffRole}
                onChange={(e) => setNewStaffRole(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
              >
                <option value="Domestic Help (Bua)">Domestic Help (Bua)</option>
                <option value="Family Driver">Family Driver</option>
                <option value="Private Tutor">Private Tutor</option>
              </select>
              <input
                type="tel"
                value={newStaffPhone}
                onChange={(e) => setNewStaffPhone(e.target.value)}
                placeholder="Mobile Number"
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
              />
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: accent.primary }}
              >
                Save & Enable Gate Alerts
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

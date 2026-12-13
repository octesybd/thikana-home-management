import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Code2,
  Menu,
} from 'lucide-react';
import {
  AccentPreset,
  AccountType,
  BuildingProfile,
  ComplaintTicket,
  DensityMode,
  DomesticStaff,
  FlatInfo,
  FlatPaymentRow,
  GateVisitor,
  GuardLog,
  GuestPass,
  Language,
  LeaveNotice,
  ManagedFlat,
  MonthlyBill,
  OwnerReview,
  SocietyExpense,
  SocietyNotice,
  SocietyPoll,
  TenantMonthlyBill,
  TenantResidenceHistory,
  ThemeMode,
  UserProfile,
  UserRole,
  VisitorStatus,
} from './types/thikana';
import {
  ACCENT_PRESETS,
  DEFAULT_USER_PROFILE,
  INITIAL_BILLS,
  INITIAL_BUILDING_PROFILE,
  INITIAL_COMPLAINTS,
  INITIAL_DOMESTIC_STAFF,
  INITIAL_EXPENSES,
  INITIAL_FLATS,
  INITIAL_FLAT_PAYMENTS,
  INITIAL_GUARD_LOGS,
  INITIAL_GUEST_PASSES,
  INITIAL_LEAVE_NOTICES,
  INITIAL_MANAGED_FLATS,
  INITIAL_NOTICES,
  INITIAL_OWNER_REVIEWS,
  INITIAL_POLLS,
  INITIAL_RESIDENCE_HISTORY,
  INITIAL_TENANT_BILLS,
  INITIAL_VISITORS,
  TARIQ_AVATAR,
} from './data/mockData';
import { monthsBetween } from './utils/tenancy';
import { SplashScreen } from './components/SplashScreen';
import { WelcomeAuthScreen } from './components/WelcomeAuthScreen';
import { FloatingNavBar, ROLE_TABS, getTabsForAccount } from './components/FloatingNavBar';
import { MenuHubDrawer } from './components/MenuHubDrawer';
import { ResidentScreens } from './components/ResidentScreens';
import { AdminScreens } from './components/AdminScreens';
import { GuardScreens } from './components/GuardScreens';
import { DashboardAnalyticsScreen } from './components/DashboardAnalyticsScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { OwnerFlatsWorkspace } from './components/OwnerFlatsWorkspace';
import { KotlinExplorer } from './components/KotlinExplorer';
import { ThikanaLogo } from './components/ThikanaLogo';

type AppStage = 'splash' | 'welcome' | 'auth' | 'main';

const STORAGE_KEYS = {
  flats: 'thikana_managed_flats_v1',
  tenantBills: 'thikana_tenant_bills_v1',
  leaves: 'thikana_leave_notices_v1',
  reviews: 'thikana_owner_reviews_v1',
  buildingProfile: 'thikana_building_profile_v1',
  residenceHistory: 'thikana_residence_history_v1',
  theme: 'thikana_theme_v1',
  accent: 'thikana_accent_v1',
};

function readStoredState<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTHS_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

function getNextMonthInfo(existingBills: TenantMonthlyBill[]) {
  const keys = existingBills.map((b) => b.monthKey).sort();
  const latestKey = keys[keys.length - 1] ?? '2026-12';
  const [yStr, mStr] = latestKey.split('-');
  let year = Number(yStr) || 2026;
  let month = Number(mStr) || 12;
  month += 1;
  if (month > 12) {
    month = 1;
    year += 1;
  }
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const monthName = MONTHS_EN[month - 1] ?? 'January';
  const monthNameBn = MONTHS_BN[month - 1] ?? 'জানুয়ারি';
  const shortMonth = monthName.slice(0, 3);
  return {
    monthKey,
    monthLabel: `${monthName} ${year}`,
    monthLabelBn: `${monthNameBn} ${year}`,
    dueDate: `05 ${shortMonth} ${year}`,
    shortMonth,
    year,
  };
}

export default function App() {
  const [stage, setStage] = useState<AppStage>('splash');
  const [menuOpen, setMenuOpen] = useState(false);
  const [kotlinSheetOpen, setKotlinSheetOpen] = useState(false);

  // User Profile & Auth state
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [role, setRole] = useState<UserRole>('resident');
  const [activeTab, setActiveTab] = useState<string>('home');
  const [tabDirection, setTabDirection] = useState<number>(1);
  const [activeFlatId, setActiveFlatId] = useState<string>(INITIAL_FLATS[0].id);

  // Obsidian Jade & Champagne Silk default + full Glassmorphism theme support
  const [theme, setTheme] = useState<ThemeMode>(() =>
    readStoredState<ThemeMode>(STORAGE_KEYS.theme, 'dark')
  );
  const [accent, setAccent] = useState<AccentPreset>(() =>
    readStoredState<AccentPreset>(STORAGE_KEYS.accent, ACCENT_PRESETS[0])
  );
  const [lang, setLang] = useState<Language>('en');
  const [density, setDensity] = useState<DensityMode>('spacious');
  const [gateSound, setGateSound] = useState(true);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Touch swipe gesture tracking for Android HorizontalPager feel
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Live reactive domain state shared across Resident / Admin / Guard
  const [visitors, setVisitors] = useState<GateVisitor[]>(INITIAL_VISITORS);
  const [guestPasses, setGuestPasses] = useState<GuestPass[]>(INITIAL_GUEST_PASSES);
  const [bills, setBills] = useState<MonthlyBill[]>(INITIAL_BILLS);
  const [staff, setStaff] = useState<DomesticStaff[]>(INITIAL_DOMESTIC_STAFF);
  const [notices, setNotices] = useState<SocietyNotice[]>(INITIAL_NOTICES);
  const [polls, setPolls] = useState<SocietyPoll[]>(INITIAL_POLLS);
  const [complaints, setComplaints] = useState<ComplaintTicket[]>(INITIAL_COMPLAINTS);
  const [flatPayments, setFlatPayments] = useState<FlatPaymentRow[]>(INITIAL_FLAT_PAYMENTS);
  const [expenses, setExpenses] = useState<SocietyExpense[]>(INITIAL_EXPENSES);
  const [guardLogs] = useState<GuardLog[]>(INITIAL_GUARD_LOGS);

  // Multi-flat Owner / Tenant tenancy, recurring billing, leave notices & reviews
  const [buildingProfile, setBuildingProfile] = useState<BuildingProfile>(() =>
    readStoredState(STORAGE_KEYS.buildingProfile, INITIAL_BUILDING_PROFILE)
  );
  const [managedFlats, setManagedFlats] = useState<ManagedFlat[]>(() =>
    readStoredState(STORAGE_KEYS.flats, INITIAL_MANAGED_FLATS)
  );
  const [tenantBills, setTenantBills] = useState<TenantMonthlyBill[]>(() =>
    readStoredState(STORAGE_KEYS.tenantBills, INITIAL_TENANT_BILLS)
  );
  const [leaveNotices, setLeaveNotices] = useState<LeaveNotice[]>(() =>
    readStoredState(STORAGE_KEYS.leaves, INITIAL_LEAVE_NOTICES)
  );
  const [ownerReviews, setOwnerReviews] = useState<OwnerReview[]>(() =>
    readStoredState(STORAGE_KEYS.reviews, INITIAL_OWNER_REVIEWS)
  );
  const [residenceHistory, setResidenceHistory] = useState<TenantResidenceHistory[]>(() =>
    readStoredState(STORAGE_KEYS.residenceHistory, INITIAL_RESIDENCE_HISTORY)
  );
  const [billingSubTabShortcut, setBillingSubTabShortcut] = useState<
    'bills' | 'leave' | 'history' | 'community' | 'reviews' | undefined
  >(undefined);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.buildingProfile, JSON.stringify(buildingProfile));
    } catch {
      // ignore storage quota errors
    }
  }, [buildingProfile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.flats, JSON.stringify(managedFlats));
    } catch {
      // ignore storage quota errors
    }
  }, [managedFlats]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.tenantBills, JSON.stringify(tenantBills));
    } catch {
      // ignore storage quota errors
    }
  }, [tenantBills]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.leaves, JSON.stringify(leaveNotices));
    } catch {
      // ignore storage quota errors
    }
  }, [leaveNotices]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(ownerReviews));
    } catch {
      // ignore storage quota errors
    }
  }, [ownerReviews]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.residenceHistory, JSON.stringify(residenceHistory));
    } catch {
      // ignore storage quota errors
    }
  }, [residenceHistory]);

  const availableTenants = useMemo(
    () =>
      managedFlats
        .filter((f) => f.tenant !== null)
        .map((f) => ({
          email: f.tenant!.email,
          name: f.tenant!.name,
          flatNumber: f.flatNumber,
        })),
    [managedFlats]
  );

  // Strict tenant isolation: only match this logged-in tenant's email
  const activeTenantFlat = useMemo(() => {
    if (userProfile.accountType !== 'tenant') return null;
    const key = userProfile.email.trim().toLowerCase();
    return (
      managedFlats.find(
        (f) => f.tenant && f.tenant.email.trim().toLowerCase() === key
      ) ?? null
    );
  }, [managedFlats, userProfile.accountType, userProfile.email]);

  const tenantPastStays = useMemo(() => {
    if (userProfile.accountType !== 'tenant') return [];
    const key = userProfile.email.trim().toLowerCase();
    return residenceHistory
      .filter((h) => h.tenantEmail.trim().toLowerCase() === key && h.moveOutDate !== null)
      .sort((a, b) => (b.moveOutDate ?? '').localeCompare(a.moveOutDate ?? ''));
  }, [residenceHistory, userProfile.accountType, userProfile.email]);

  const baseFlat = INITIAL_FLATS.find((f) => f.id === activeFlatId) ?? INITIAL_FLATS[0];
  const activeFlat: FlatInfo = useMemo(() => {
    if (userProfile.accountType === 'tenant') {
      if (activeTenantFlat) {
        return {
          ...baseFlat,
          id: activeTenantFlat.id,
          flatNumber: activeTenantFlat.flatNumber,
          buildingName: activeTenantFlat.buildingName,
          buildingBn: activeTenantFlat.buildingBn,
          address: buildingProfile.address,
          addressBn: buildingProfile.addressBn,
          residentName: activeTenantFlat.tenant?.name ?? userProfile.name,
          residentNameBn: activeTenantFlat.tenant?.nameBn ?? userProfile.nameBn,
          ownership: 'Tenant',
          ownershipBn: 'ভাড়াটিয়া',
          sqft: activeTenantFlat.sqft,
          floor: activeTenantFlat.floor,
        };
      }
      return {
        ...baseFlat,
        id: 'between-homes',
        flatNumber: '—',
        buildingName: buildingProfile.name,
        buildingBn: buildingProfile.nameBn,
        address: buildingProfile.address,
        addressBn: buildingProfile.addressBn,
        residentName: userProfile.name,
        residentNameBn: userProfile.nameBn,
        ownership: 'Tenant',
        ownershipBn: 'ভাড়াটিয়া',
        sqft: 0,
        floor: 0,
      };
    }

    // Owner / Admin / Guard stay strictly on owner/building identity (never Flat 4B Tenant)
    const ownerBase = INITIAL_FLATS[0];
    return {
      ...(userProfile.accountType === 'owner' ? ownerBase : baseFlat),
      buildingName: buildingProfile.name,
      buildingBn: buildingProfile.nameBn,
      address: buildingProfile.address,
      addressBn: buildingProfile.addressBn,
    };
  }, [
    activeTenantFlat,
    baseFlat,
    buildingProfile.address,
    buildingProfile.addressBn,
    buildingProfile.name,
    buildingProfile.nameBn,
    userProfile.accountType,
    userProfile.name,
    userProfile.nameBn,
  ]);

  const pendingOwnerAlerts = useMemo(
    () => leaveNotices.filter((l) => l.status === 'pending').length,
    [leaveNotices]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'amoled', 'glass');
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'amoled') {
      root.classList.add('dark', 'amoled');
    } else if (theme === 'glass') {
      root.classList.add('dark', 'glass');
    }
    root.style.setProperty('--brand-primary', accent.primary);
    root.style.setProperty('--brand-accent', accent.secondary);
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
      window.localStorage.setItem(STORAGE_KEYS.accent, JSON.stringify(accent));
    } catch {
      // ignore storage quota errors
    }
  }, [theme, accent]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSelectTab = (nextTabId: string) => {
    const tabs = getTabsForAccount(role, userProfile.accountType);
    const currentIndex = tabs.findIndex((tItem) => tItem.id === activeTab);
    const nextIndex = tabs.findIndex((tItem) => tItem.id === nextTabId);
    if (nextIndex !== -1 && currentIndex !== -1) {
      setTabDirection(nextIndex >= currentIndex ? 1 : -1);
    }
    setBillingSubTabShortcut(undefined);
    setActiveTab(nextTabId);
  };

  const handleOpenPreviousHomes = () => {
    setBillingSubTabShortcut('history');
    setActiveTab('billing');
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (stage !== 'main' || kotlinSheetOpen || menuOpen) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || stage !== 'main' || kotlinSheetOpen || menuOpen) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      const tabs = getTabsForAccount(role, userProfile.accountType);
      const idx = tabs.findIndex((item) => item.id === activeTab);
      if (idx === -1) return;
      if (dx < 0 && idx < tabs.length - 1) {
        if ('vibrate' in navigator) navigator.vibrate(6);
        setTabDirection(1);
        setActiveTab(tabs[idx + 1].id);
      } else if (dx > 0 && idx > 0) {
        if ('vibrate' in navigator) navigator.vibrate(6);
        setTabDirection(-1);
        setActiveTab(tabs[idx - 1].id);
      }
    }
  };

  const applyAccountType = (type: AccountType) => {
    setUserProfile((prev) => ({ ...prev, accountType: type }));
    if (type === 'admin') {
      setRole('admin');
      setActiveTab(ROLE_TABS.admin[0].id);
    } else if (type === 'guard') {
      setRole('guard');
      setActiveTab(ROLE_TABS.guard[0].id);
    } else {
      setRole('resident');
      setActiveTab('home');
      setActiveFlatId('flat-5a');
    }
  };

  const handleSwitchToTenantAccount = (tenantEmail: string) => {
    const matchedFlat = managedFlats.find(
      (f) => f.tenant && f.tenant.email.toLowerCase() === tenantEmail.toLowerCase()
    );
    if (!matchedFlat || !matchedFlat.tenant) {
      applyAccountType('tenant');
      return;
    }
    const tenant = matchedFlat.tenant;
    setUserProfile((prev) => ({
      ...prev,
      name: tenant.name,
      nameBn: tenant.nameBn,
      username: `@${tenant.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}`,
      bio: `Tenant · Flat ${matchedFlat.flatNumber}, ${matchedFlat.buildingName}`,
      email: tenant.email,
      phone: tenant.phone,
      accountType: 'tenant',
      avatar: TARIQ_AVATAR,
    }));
    setRole('resident');
    setActiveTab('home');
    showToast(`Signed in as ${tenant.name} (Flat ${matchedFlat.flatNumber})`);
  };

  const handleCompleteAuth = (profile: UserProfile) => {
    const cleanInputEmail = profile.email.trim().toLowerCase();
    const exactTenantFlat =
      profile.accountType === 'tenant'
        ? managedFlats.find(
            (f) => f.tenant && f.tenant.email.trim().toLowerCase() === cleanInputEmail
          )
        : null;

    // Only auto-fallback to the first occupied tenant flat if logging in with the generic demo email
    const matchedFlat =
      profile.accountType === 'tenant'
        ? exactTenantFlat ??
          (cleanInputEmail === 'octesy@email.com'
            ? managedFlats.find((f) => f.tenant !== null) ?? null
            : null)
        : null;

    if (profile.accountType === 'tenant' && matchedFlat?.tenant) {
      setUserProfile({
        ...profile,
        name: matchedFlat.tenant.name,
        nameBn: matchedFlat.tenant.nameBn,
        email: matchedFlat.tenant.email,
        phone: matchedFlat.tenant.phone,
        username: `@${matchedFlat.tenant.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}`,
        bio: `Tenant · Flat ${matchedFlat.flatNumber}, ${matchedFlat.buildingName}`,
      });
    } else {
      setUserProfile(profile);
    }
    applyAccountType(profile.accountType);
    setStage('main');
    showToast(`Signed in as ${profile.email} (${profile.accountType})`);
  };

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    if (nextRole === 'admin') {
      setUserProfile((p) => ({ ...p, accountType: 'admin' }));
      setActiveTab(ROLE_TABS.admin[0].id);
    } else if (nextRole === 'guard') {
      setUserProfile((p) => ({ ...p, accountType: 'guard' }));
      setActiveTab(ROLE_TABS.guard[0].id);
    } else {
      const nextType = userProfile.accountType === 'tenant' ? 'tenant' : 'owner';
      setUserProfile((p) => ({ ...p, accountType: nextType }));
      setActiveTab(getTabsForAccount('resident', nextType)[0].id);
    }
  };

  const handleTriggerRefresh = () => {
    setIsRefreshing(true);
    window.setTimeout(() => {
      setIsRefreshing(false);
      showToast(lang === 'bn' ? 'সর্বশেষ তথ্য হালনাগাদ হয়েছে' : 'Synced with Gate & Society Desk');
    }, 650);
  };

  // Domain handlers
  const handleUpdateVisitorStatus = (id: string, status: VisitorStatus) => {
    setVisitors((prev) => prev.map((v) => (v.id === id ? { ...v, status } : v)));
  };

  const handleAddVisitorFromGuard = (
    visitor: Omit<GateVisitor, 'id' | 'timestamp' | 'status'>
  ) => {
    const created: GateVisitor = {
      ...visitor,
      id: `vis-${Date.now()}`,
      timestamp: 'Just now',
      status: 'pending',
    };
    setVisitors((prev) => [created, ...prev]);
  };

  const handleCreateGuestPass = (pass: Omit<GuestPass, 'id' | 'passCode' | 'status'>) => {
    const code = `THK-GVH-${pass.flatNumber}-${Math.floor(1000 + Math.random() * 8999)}`;
    setGuestPasses((prev) => [
      { ...pass, id: `pass-${Date.now()}`, passCode: code, status: 'active' },
      ...prev,
    ]);
  };

  const handlePayBill = (
    billId: string,
    method: MonthlyBill['paymentMethod'],
    txId: string
  ) => {
    setBills((prev) =>
      prev.map((b) =>
        b.id === billId
          ? {
              ...b,
              status: 'paid',
              paymentMethod: method,
              transactionId: txId,
              paidAt: 'Just now',
            }
          : b
      )
    );
    setFlatPayments((prev) =>
      prev.map((fp) =>
        fp.flatNumber === activeFlat.flatNumber
          ? { ...fp, status: 'paid', method: method ?? 'bKash' }
          : fp
      )
    );
  };

  const handleToggleStaffNotify = (id: string, field: 'notifyEntry' | 'notifyExit') => {
    setStaff((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: !s[field] } : s))
    );
  };

  const handleAddStaff = (item: Omit<DomesticStaff, 'id' | 'isInside' | 'lastActivity'>) => {
    setStaff((prev) => [
      {
        ...item,
        id: `st-${Date.now()}`,
        isInside: false,
        lastActivity: 'Registered today',
      },
      ...prev,
    ]);
  };

  const handleVotePoll = (pollId: string, optionId: string) => {
    setPolls((prev) =>
      prev.map((poll) => {
        if (poll.id !== pollId) return poll;
        const alreadyVoted = poll.votedOptionId;
        return {
          ...poll,
          votedOptionId: optionId,
          options: poll.options.map((o) => {
            if (o.id === optionId && alreadyVoted !== optionId) {
              return { ...o, votes: o.votes + 1 };
            }
            if (o.id === alreadyVoted && alreadyVoted !== optionId) {
              return { ...o, votes: Math.max(0, o.votes - 1) };
            }
            return o;
          }),
        };
      })
    );
  };

  const handleCreateComplaint = (
    ticket: Omit<ComplaintTicket, 'id' | 'createdAt' | 'status' | 'assignedTo'>
  ) => {
    setComplaints((prev) => [
      {
        ...ticket,
        id: `cmp-${Math.floor(200 + Math.random() * 799)}`,
        createdAt: 'Just now',
        status: 'Submitted',
        assignedTo: 'Pending Caretaker Assignment',
      },
      ...prev,
    ]);
  };

  const handleRemindFlat = (flatNumber: string) => {
    setFlatPayments((prev) =>
      prev.map((fp) =>
        fp.flatNumber === flatNumber ? { ...fp, remindedAt: 'Just now' } : fp
      )
    );
  };

  const handleAddExpense = (exp: Omit<SocietyExpense, 'id'>) => {
    setExpenses((prev) => [{ ...exp, id: `exp-${Date.now()}` }, ...prev]);
  };

  const handlePublishNotice = (notice: Omit<SocietyNotice, 'id' | 'date'>) => {
    setNotices((prev) => [
      { ...notice, id: `not-${Date.now()}`, date: 'Just now' },
      ...prev,
    ]);
  };

  const handlePublishPoll = (question: string, options: string[]) => {
    setPolls((prev) => [
      {
        id: `poll-${Date.now()}`,
        question,
        questionBn: question,
        closesAt: 'Closes in 7 days',
        votedOptionId: null,
        options: options.map((label, idx) => ({
          id: `opt-${Date.now()}-${idx}`,
          label,
          labelBn: label,
          votes: 0,
        })),
      },
      ...prev,
    ]);
  };

  // Multi-flat Owner & Tenant handlers
  const handleAddFlatOrTenant = (payload: {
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
  }) => {
    const cleanEmail = payload.tenantEmail.trim().toLowerCase();
    const safeNotice = Math.max(2, payload.leaveNoticeMonths);
    const todayIso = new Date().toISOString().slice(0, 10);
    const newTenant = {
      id: `ten-${Date.now()}`,
      name: payload.tenantName.trim(),
      nameBn: payload.tenantName.trim(),
      email: cleanEmail,
      phone: payload.tenantPhone.trim(),
      nidNumber: payload.tenantNid.trim(),
      moveInDate: todayIso,
    };

    let assignedFlatId = payload.targetFlatId;
    let assignedFlatNumber = payload.flatNumber.trim().toUpperCase();

    if (payload.targetFlatId === 'new') {
      assignedFlatId = `flat-${assignedFlatNumber.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now()}`;
      const newFlat: ManagedFlat = {
        id: assignedFlatId,
        flatNumber: assignedFlatNumber,
        buildingName: buildingProfile.name,
        buildingBn: buildingProfile.nameBn,
        sqft: payload.sqft,
        floor: payload.floor,
        ownerName: userProfile.name,
        ownerEmail: userProfile.email,
        tenant: newTenant,
        recurringRent: payload.recurringRent,
        recurringServiceCharge: payload.recurringServiceCharge,
        recurringGasBill: payload.recurringGasBill,
        securityDeposit: payload.securityDeposit,
        leaveNoticeMonths: safeNotice,
        rentHistory: [
          {
            id: `rev-${Date.now()}`,
            date: 'Dec 2026',
            rentAmount: payload.recurringRent,
            serviceCharge: payload.recurringServiceCharge,
            gasBill: payload.recurringGasBill,
            note: 'Initial lease baseline',
          },
        ],
      };
      setManagedFlats((prev) => [newFlat, ...prev]);
    } else {
      const existing = managedFlats.find((f) => f.id === payload.targetFlatId);
      assignedFlatNumber = existing?.flatNumber ?? assignedFlatNumber;
      setManagedFlats((prev) =>
        prev.map((f) =>
          f.id === payload.targetFlatId
            ? {
                ...f,
                tenant: newTenant,
                recurringRent: payload.recurringRent,
                recurringServiceCharge: payload.recurringServiceCharge,
                recurringGasBill: payload.recurringGasBill,
                securityDeposit: payload.securityDeposit,
                leaveNoticeMonths: safeNotice,
                rentHistory: [
                  {
                    id: `rev-${Date.now()}`,
                    date: 'Dec 2026',
                    rentAmount: payload.recurringRent,
                    serviceCharge: payload.recurringServiceCharge,
                    gasBill: payload.recurringGasBill,
                    note: 'New tenant onboarding',
                  },
                  ...f.rentHistory,
                ],
              }
            : f
        )
      );
    }

    // Record active stay in Residence History for screening & previous homes tracking
    setResidenceHistory((prev) => [
      {
        id: `rh-${Date.now()}`,
        tenantEmail: cleanEmail,
        tenantName: newTenant.name,
        tenantPhone: newTenant.phone,
        tenantNid: newTenant.nidNumber,
        flatNumber: assignedFlatNumber,
        buildingName: buildingProfile.name,
        area: buildingProfile.address,
        ownerName: userProfile.name,
        moveInDate: todayIso,
        moveOutDate: null,
        durationMonths: 1,
        monthlyRent: payload.recurringRent,
        duesCleared: true,
      },
      ...prev,
    ]);

    const latestKey =
      tenantBills.map((b) => b.monthKey).sort().slice(-1)[0] ?? '2026-12';
    const [yStr, mStr] = latestKey.split('-');
    const mIdx = (Number(mStr) || 12) - 1;
    const mEn = MONTHS_EN[mIdx] ?? 'December';
    const mBn = MONTHS_BN[mIdx] ?? 'ডিসেম্বর';

    const createdBill: TenantMonthlyBill = {
      id: `tb-${assignedFlatNumber.toLowerCase()}-${Date.now()}`,
      flatId: assignedFlatId,
      flatNumber: assignedFlatNumber,
      monthKey: latestKey,
      monthLabel: `${mEn} ${yStr}`,
      monthLabelBn: `${mBn} ${yStr}`,
      dueDate: `05 ${mEn.slice(0, 3)} ${yStr}`,
      rentAmount: payload.recurringRent,
      serviceCharge: payload.recurringServiceCharge,
      gasBill: payload.recurringGasBill,
      electricityBill: payload.initialElectricity,
      waterBill: payload.initialWater,
      utilitiesFinalized: true,
      status: 'unpaid',
    };

    setTenantBills((prev) => [createdBill, ...prev]);
    setFlatPayments((prev) => [
      {
        flatNumber: assignedFlatNumber,
        residentName: newTenant.name,
        occupancy: 'Tenant',
        month: mEn.slice(0, 3),
        year: Number(yStr) || 2026,
        datePaid: todayIso,
        rentAmount: payload.recurringRent,
        serviceCharge: payload.recurringServiceCharge,
        utilities: payload.recurringGasBill + payload.initialElectricity + payload.initialWater,
        amount:
          payload.recurringServiceCharge +
          payload.recurringGasBill +
          payload.initialElectricity +
          payload.initialWater,
        status: 'due',
      },
      ...prev,
    ]);
    showToast(`Added ${newTenant.name} to Flat ${assignedFlatNumber} (${cleanEmail})`);
  };

  const handleEditTenantDetails = (
    flatId: string,
    payload: {
      name: string;
      email: string;
      phone: string;
      nidNumber: string;
      moveInDate: string;
      transferToFlatId?: string;
    }
  ) => {
    const sourceFlat = managedFlats.find((f) => f.id === flatId);
    if (!sourceFlat || !sourceFlat.tenant) return;

    const oldTenant = sourceFlat.tenant;
    const cleanEmail = payload.email.trim().toLowerCase();
    const todayIso = new Date().toISOString().slice(0, 10);

    if (payload.transferToFlatId && payload.transferToFlatId !== flatId) {
      const destFlat = managedFlats.find((f) => f.id === payload.transferToFlatId);
      if (!destFlat) return;

      const hasUnpaidOnOld = tenantBills.some(
        (b) => b.flatId === sourceFlat.id && b.status === 'unpaid'
      );

      setManagedFlats((prev) =>
        prev.map((f) => {
          if (f.id === sourceFlat.id) {
            return { ...f, tenant: null };
          }
          if (f.id === destFlat.id) {
            return {
              ...f,
              tenant: {
                ...oldTenant,
                name: payload.name.trim(),
                nameBn: payload.name.trim(),
                email: cleanEmail,
                phone: payload.phone.trim(),
                nidNumber: payload.nidNumber.trim(),
                moveInDate: todayIso,
              },
            };
          }
          return f;
        })
      );

      setResidenceHistory((prev) => {
        let closedExisting = false;
        const updated = prev.map((r) => {
          if (
            r.moveOutDate === null &&
            r.flatNumber === sourceFlat.flatNumber &&
            r.tenantEmail.trim().toLowerCase() === oldTenant.email.trim().toLowerCase()
          ) {
            closedExisting = true;
            return {
              ...r,
              moveOutDate: todayIso,
              durationMonths: monthsBetween(r.moveInDate, todayIso),
              duesCleared: !hasUnpaidOnOld,
              leaveReason: `Transferred to Flat ${destFlat.flatNumber} (${buildingProfile.name})`,
            };
          }
          return r;
        });

        const archivedOld = closedExisting
          ? updated
          : [
              {
                id: `rh-closed-${Date.now()}`,
                tenantEmail: oldTenant.email,
                tenantName: oldTenant.name,
                tenantPhone: oldTenant.phone,
                tenantNid: oldTenant.nidNumber,
                flatNumber: sourceFlat.flatNumber,
                buildingName: sourceFlat.buildingName,
                area: buildingProfile.address,
                ownerName: sourceFlat.ownerName,
                moveInDate: oldTenant.moveInDate,
                moveOutDate: todayIso,
                durationMonths: monthsBetween(oldTenant.moveInDate, todayIso),
                monthlyRent: sourceFlat.recurringRent,
                duesCleared: !hasUnpaidOnOld,
                leaveReason: `Transferred to Flat ${destFlat.flatNumber} (${buildingProfile.name})`,
              },
              ...updated,
            ];

        return [
          {
            id: `rh-new-${Date.now()}`,
            tenantEmail: cleanEmail,
            tenantName: payload.name.trim(),
            tenantPhone: payload.phone.trim(),
            tenantNid: payload.nidNumber.trim(),
            flatNumber: destFlat.flatNumber,
            buildingName: destFlat.buildingName,
            area: buildingProfile.address,
            ownerName: destFlat.ownerName,
            moveInDate: todayIso,
            moveOutDate: null,
            durationMonths: 1,
            monthlyRent: destFlat.recurringRent,
            duesCleared: true,
          },
          ...archivedOld,
        ];
      });

      showToast(
        `Transferred ${payload.name.trim()} from Flat ${sourceFlat.flatNumber} to Flat ${destFlat.flatNumber}`
      );
      return;
    }

    setManagedFlats((prev) =>
      prev.map((f) =>
        f.id === flatId && f.tenant
          ? {
              ...f,
              tenant: {
                ...f.tenant,
                name: payload.name.trim(),
                nameBn: payload.name.trim(),
                email: cleanEmail,
                phone: payload.phone.trim(),
                nidNumber: payload.nidNumber.trim(),
                moveInDate: payload.moveInDate || f.tenant.moveInDate,
              },
            }
          : f
      )
    );

    setResidenceHistory((prev) =>
      prev.map((r) =>
        r.moveOutDate === null &&
        r.flatNumber === sourceFlat.flatNumber &&
        r.tenantEmail.trim().toLowerCase() === oldTenant.email.trim().toLowerCase()
          ? {
              ...r,
              tenantName: payload.name.trim(),
              tenantEmail: cleanEmail,
              tenantPhone: payload.phone.trim(),
              tenantNid: payload.nidNumber.trim(),
              moveInDate: payload.moveInDate || r.moveInDate,
              durationMonths: monthsBetween(payload.moveInDate || r.moveInDate, todayIso),
            }
          : r
      )
    );

    showToast(`Updated tenant profile for Flat ${sourceFlat.flatNumber}`);
  };

  const handleVacateFlat = (flatId: string, reason: string) => {
    const targetFlat = managedFlats.find((f) => f.id === flatId);
    if (!targetFlat || !targetFlat.tenant) return;

    const tenant = targetFlat.tenant;
    const todayIso = new Date().toISOString().slice(0, 10);
    const hasUnpaid = tenantBills.some((b) => b.flatId === flatId && b.status === 'unpaid');
    const cleanReason = reason.trim() || 'Tenancy concluded & handed over';

    setResidenceHistory((prev) => {
      let matched = false;
      const updated = prev.map((r) => {
        if (
          r.moveOutDate === null &&
          r.flatNumber === targetFlat.flatNumber &&
          r.tenantEmail.trim().toLowerCase() === tenant.email.trim().toLowerCase()
        ) {
          matched = true;
          return {
            ...r,
            moveOutDate: todayIso,
            durationMonths: monthsBetween(r.moveInDate, todayIso),
            duesCleared: !hasUnpaid,
            leaveReason: cleanReason,
          };
        }
        return r;
      });
      if (matched) return updated;
      return [
        {
          id: `rh-vac-${Date.now()}`,
          tenantEmail: tenant.email,
          tenantName: tenant.name,
          tenantPhone: tenant.phone,
          tenantNid: tenant.nidNumber,
          flatNumber: targetFlat.flatNumber,
          buildingName: targetFlat.buildingName,
          area: buildingProfile.address,
          ownerName: targetFlat.ownerName,
          moveInDate: tenant.moveInDate,
          moveOutDate: todayIso,
          durationMonths: monthsBetween(tenant.moveInDate, todayIso),
          monthlyRent: targetFlat.recurringRent,
          duesCleared: !hasUnpaid,
          leaveReason: cleanReason,
        },
        ...updated,
      ];
    });

    setManagedFlats((prev) =>
      prev.map((f) => (f.id === flatId ? { ...f, tenant: null } : f))
    );
    showToast(`Ended tenancy for ${tenant.name} · Flat ${targetFlat.flatNumber} archived & vacant`);
  };

  const handleUpdateRecurringTerms = (
    flatId: string,
    payload: {
      recurringRent: number;
      recurringServiceCharge: number;
      recurringGasBill: number;
      securityDeposit: number;
      leaveNoticeMonths: number;
      note: string;
    }
  ) => {
    const safeNotice = Math.max(2, payload.leaveNoticeMonths);
    setManagedFlats((prev) =>
      prev.map((f) =>
        f.id === flatId
          ? {
              ...f,
              recurringRent: payload.recurringRent,
              recurringServiceCharge: payload.recurringServiceCharge,
              recurringGasBill: payload.recurringGasBill,
              securityDeposit: payload.securityDeposit,
              leaveNoticeMonths: safeNotice,
              rentHistory: [
                {
                  id: `rev-${Date.now()}`,
                  date: new Date().toLocaleDateString('en-GB', {
                    month: 'short',
                    year: 'numeric',
                  }),
                  rentAmount: payload.recurringRent,
                  serviceCharge: payload.recurringServiceCharge,
                  gasBill: payload.recurringGasBill,
                  note: payload.note || 'Updated recurring terms',
                },
                ...f.rentHistory,
              ],
            }
          : f
      )
    );
    setTenantBills((prev) =>
      prev.map((b) =>
        b.flatId === flatId && b.status === 'unpaid'
          ? {
              ...b,
              rentAmount: payload.recurringRent,
              serviceCharge: payload.recurringServiceCharge,
              gasBill: payload.recurringGasBill,
            }
          : b
      )
    );
    showToast('Recurring rent, deposit & policy updated for all future months');
  };

  const handleSetMonthlyUtilities = (
    billId: string,
    electricityBill: number,
    waterBill: number,
    gasBill: number
  ) => {
    setTenantBills((prev) =>
      prev.map((b) =>
        b.id === billId
          ? {
              ...b,
              electricityBill,
              waterBill,
              gasBill,
              utilitiesFinalized: true,
            }
          : b
      )
    );
    showToast('Monthly Electricity & Water bills updated');
  };

  const handleGenerateNextMonth = () => {
    const next = getNextMonthInfo(tenantBills);
    const occupiedFlats = managedFlats.filter((f) => f.tenant !== null);
    if (occupiedFlats.length === 0) {
      showToast('Add a tenant to at least one flat first');
      return;
    }
    const newBills: TenantMonthlyBill[] = occupiedFlats.map((f) => ({
      id: `tb-${f.flatNumber.toLowerCase()}-${next.monthKey}-${Date.now()}`,
      flatId: f.id,
      flatNumber: f.flatNumber,
      monthKey: next.monthKey,
      monthLabel: next.monthLabel,
      monthLabelBn: next.monthLabelBn,
      dueDate: next.dueDate,
      rentAmount: f.recurringRent,
      serviceCharge: f.recurringServiceCharge,
      gasBill: f.recurringGasBill,
      electricityBill: null,
      waterBill: null,
      utilitiesFinalized: false,
      status: 'unpaid',
    }));

    setTenantBills((prev) => [...newBills, ...prev]);
    setFlatPayments((prev) => [
      ...occupiedFlats.map((f) => ({
        flatNumber: f.flatNumber,
        residentName: f.tenant!.name,
        occupancy: 'Tenant' as const,
        month: next.shortMonth,
        year: next.year,
        datePaid: `${next.monthKey}-05`,
        rentAmount: f.recurringRent,
        serviceCharge: f.recurringServiceCharge,
        utilities: f.recurringGasBill,
        amount: f.recurringServiceCharge + f.recurringGasBill,
        status: 'due' as const,
      })),
      ...prev,
    ]);
    showToast(
      `Generated ${next.monthLabel}: Rent & Service repeated automatically; enter Electricity & Water`
    );
  };

  const handlePayTenantBill = (
    billId: string,
    method: TenantMonthlyBill['paymentMethod'],
    txId: string
  ) => {
    const targetBill = tenantBills.find((b) => b.id === billId);
    setTenantBills((prev) =>
      prev.map((b) =>
        b.id === billId
          ? {
              ...b,
              status: 'paid',
              paymentMethod: method,
              transactionId: txId,
              paidAt: 'Just now',
            }
          : b
      )
    );
    if (targetBill) {
      setFlatPayments((prev) =>
        prev.map((fp) =>
          fp.flatNumber === targetBill.flatNumber && fp.status === 'due'
            ? { ...fp, status: 'paid', method: method ?? 'bKash' }
            : fp
        )
      );
    }
  };

  const handleRemindTenantBill = (flatNumber: string, monthLabel: string) => {
    setFlatPayments((prev) =>
      prev.map((fp) =>
        fp.flatNumber === flatNumber ? { ...fp, remindedAt: 'Just now' } : fp
      )
    );
    showToast(`Sent payment reminder to Flat ${flatNumber} (${monthLabel})`);
  };

  const handleResetDemoData = () => {
    try {
      Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // ignore storage errors
    }
    setBuildingProfile(INITIAL_BUILDING_PROFILE);
    setManagedFlats(INITIAL_MANAGED_FLATS);
    setTenantBills(INITIAL_TENANT_BILLS);
    setLeaveNotices(INITIAL_LEAVE_NOTICES);
    setOwnerReviews(INITIAL_OWNER_REVIEWS);
    setResidenceHistory(INITIAL_RESIDENCE_HISTORY);
    setFlatPayments(INITIAL_FLAT_PAYMENTS);
    setBills(INITIAL_BILLS);
    setVisitors(INITIAL_VISITORS);
    setExpenses(INITIAL_EXPENSES);
    setComplaints(INITIAL_COMPLAINTS);
    showToast('Restored clean Thikana v1.0.0 demo dataset');
  };

  const handleSubmitLeaveNotice = (payload: {
    flatId: string;
    flatNumber: string;
    tenantName: string;
    tenantEmail: string;
    intendedMoveOutDate: string;
    policyMonthsRequired: number;
    reason: string;
  }) => {
    const created: LeaveNotice = {
      id: `leave-${Date.now()}`,
      ...payload,
      requestedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      status: 'pending',
    };
    setLeaveNotices((prev) => [created, ...prev]);
  };

  const handleUpdateLeaveStatus = (noticeId: string, status: 'approved' | 'completed') => {
    const target = leaveNotices.find((l) => l.id === noticeId);
    setLeaveNotices((prev) =>
      prev.map((l) => (l.id === noticeId ? { ...l, status } : l))
    );
    if (status === 'completed' && target) {
      const todayIso = new Date().toISOString().slice(0, 10);
      const targetFlat = managedFlats.find((f) => f.id === target.flatId);
      setResidenceHistory((prev) => {
        let matched = false;
        const updated = prev.map((r) => {
          if (
            r.moveOutDate === null &&
            r.flatNumber === target.flatNumber &&
            r.tenantEmail.trim().toLowerCase() === target.tenantEmail.trim().toLowerCase()
          ) {
            matched = true;
            return {
              ...r,
              moveOutDate: todayIso,
              durationMonths: monthsBetween(r.moveInDate, todayIso),
              duesCleared: true,
              leaveReason: target.reason,
            };
          }
          return r;
        });
        if (matched || !targetFlat?.tenant) return updated;
        return [
          {
            id: `rh-leave-${Date.now()}`,
            tenantEmail: target.tenantEmail,
            tenantName: target.tenantName,
            tenantPhone: targetFlat.tenant.phone,
            tenantNid: targetFlat.tenant.nidNumber,
            flatNumber: target.flatNumber,
            buildingName: targetFlat.buildingName,
            area: buildingProfile.address,
            ownerName: targetFlat.ownerName,
            moveInDate: targetFlat.tenant.moveInDate,
            moveOutDate: todayIso,
            durationMonths: monthsBetween(targetFlat.tenant.moveInDate, todayIso),
            monthlyRent: targetFlat.recurringRent,
            duesCleared: true,
            leaveReason: target.reason,
          },
          ...updated,
        ];
      });
      setManagedFlats((prev) =>
        prev.map((f) => (f.id === target.flatId ? { ...f, tenant: null } : f))
      );
      showToast(`Flat ${target.flatNumber} marked vacated and archived to past stays`);
    } else if (target) {
      showToast(`Approved move-out notice for Flat ${target.flatNumber}`);
    }
  };

  const handleSubmitReview = (review: Omit<OwnerReview, 'id' | 'date'>) => {
    const created: OwnerReview = {
      ...review,
      id: `rev-${Date.now()}`,
      date: new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
    };
    setOwnerReviews((prev) => [created, ...prev]);
    setLeaveNotices((prev) =>
      prev.map((l) =>
        l.flatNumber === review.flatNumber && l.tenantName === review.tenantName
          ? { ...l, reviewSubmitted: true }
          : l
      )
    );
  };

  if (stage === 'splash') {
    return (
      <AnimatePresence mode="wait">
        <SplashScreen
          key="splash"
          onFinish={() => setStage('welcome')}
          accentColor={accent.primary}
        />
      </AnimatePresence>
    );
  }

  if (stage === 'welcome' || stage === 'auth') {
    return (
      <WelcomeAuthScreen
        initialStep={stage}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'bn' : 'en'))}
        availableTenants={availableTenants}
        isGlass={theme === 'glass'}
        accentPrimary={accent.primary}
        accentSecondary={accent.secondary}
        onCompleteAuth={handleCompleteAuth}
      />
    );
  }

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative h-[100dvh] w-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden"
    >
      {/* Full-App Ambient Depth Backdrop for Glassmorphism Theme */}
      {theme === 'glass' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050914]"
        >
          <div
            className="animate-glass-slow absolute -top-28 -left-24 h-[420px] w-[420px] rounded-full opacity-45 blur-[95px]"
            style={{ backgroundColor: accent.primary }}
          />
          <div
            className="animate-glass-alt absolute top-[32%] -right-24 h-[380px] w-[380px] rounded-full opacity-30 blur-[100px]"
            style={{ backgroundColor: accent.secondary }}
          />
          <div
            className="animate-glass-slow absolute -bottom-28 left-[18%] h-[360px] w-[360px] rounded-full bg-[#3B82F6]/30 blur-[105px]"
          />
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
        </div>
      )}

      {/* Minimal Native Android Top App Bar — Only Menu, Logo & Thikana */}
      <header className="relative shrink-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 h-15">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open Settings & Menu Hub"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center hover:opacity-85 active:scale-95 transition-all shrink-0"
            >
              <Menu size={19} />
            </button>
            <div className="flex items-center gap-2.5">
              <ThikanaLogo size={32} accentColor={accent.primary} />
              <span className="text-lg font-extrabold font-display tracking-tight whitespace-nowrap">
                {lang === 'bn' ? 'ঠিকানা' : 'Thikana'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Smooth Scrollable Android Viewport */}
      <main className="relative z-10 android-scroll flex-1 px-4 sm:px-6 py-5">
        <div className="mx-auto max-w-6xl pb-4">
          {isRefreshing ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-44 rounded-3xl animate-shimmer border border-[var(--border-hairline)]"
                />
              ))}
            </div>
          ) : (
            <AnimatePresence mode="wait" custom={tabDirection}>
              <motion.div
                key={`${role}-${activeTab}`}
                custom={tabDirection}
                initial={{ opacity: 0, x: tabDirection * 24, scale: 0.99 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: tabDirection * -24, scale: 0.99 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'profile' ? (
                  <ProfileScreen
                    user={userProfile}
                    onUpdateUser={setUserProfile}
                    onSwitchAccountType={applyAccountType}
                    buildingProfile={buildingProfile}
                    managedFlats={managedFlats}
                    activeTenantFlat={activeTenantFlat}
                    tenantPastStays={tenantPastStays}
                    onOpenFlatsMenu={() => handleSelectTab('flats')}
                    onOpenPreviousHomes={handleOpenPreviousHomes}
                    flats={INITIAL_FLATS}
                    activeFlatId={activeFlatId}
                    onSelectFlat={setActiveFlatId}
                    theme={theme}
                    onChangeTheme={setTheme}
                    accent={accent}
                    onChangeAccent={setAccent}
                    lang={lang}
                    onChangeLang={setLang}
                    density={density}
                    onChangeDensity={setDensity}
                    gateSound={gateSound}
                    onToggleGateSound={() => setGateSound((s) => !s)}
                    onSync={handleTriggerRefresh}
                    onOpenKotlin={() => setKotlinSheetOpen(true)}
                    onReplayWelcome={() => setStage('welcome')}
                    onResetDemoData={handleResetDemoData}
                    onLogout={() => {
                      setStage('auth');
                      showToast('Signed out');
                    }}
                    onToast={showToast}
                  />
                ) : role === 'resident' && activeTab === 'flats' ? (
                  <OwnerFlatsWorkspace
                    lang={lang}
                    accent={accent}
                    density={density}
                    ownerName={userProfile.name}
                    ownerEmail={userProfile.email}
                    buildingProfile={buildingProfile}
                    onUpdateBuildingProfile={(next) => {
                      setBuildingProfile(next);
                      showToast('Building profile updated');
                    }}
                    managedFlats={managedFlats}
                    tenantBills={tenantBills}
                    leaveNotices={leaveNotices}
                    ownerReviews={ownerReviews}
                    residenceHistory={residenceHistory}
                    onAddFlatOrTenant={handleAddFlatOrTenant}
                    onEditTenantDetails={handleEditTenantDetails}
                    onVacateFlat={handleVacateFlat}
                    onUpdateRecurringTerms={handleUpdateRecurringTerms}
                    onSetMonthlyUtilities={handleSetMonthlyUtilities}
                    onGenerateNextMonth={handleGenerateNextMonth}
                    onPayTenantBill={handlePayTenantBill}
                    onRemindTenantBill={handleRemindTenantBill}
                    onUpdateLeaveStatus={handleUpdateLeaveStatus}
                    onSwitchToTenantPreview={handleSwitchToTenantAccount}
                    onToast={showToast}
                  />
                ) : role === 'resident' && activeTab === 'dashboard' ? (
                  <DashboardAnalyticsScreen
                    lang={lang}
                    accent={accent}
                    density={density}
                    accountType={userProfile.accountType}
                    tenantFlatNumber={activeTenantFlat?.flatNumber}
                    tenantName={userProfile.name}
                    tenantMoveInDate={activeTenantFlat?.tenant?.moveInDate}
                    managedFlats={managedFlats}
                    tenantBills={tenantBills}
                    flatPayments={flatPayments}
                    expenses={expenses}
                    buildingProfile={buildingProfile}
                    onToast={showToast}
                  />
                ) : role === 'resident' ? (
                  <ResidentScreens
                    activeTab={activeTab}
                    onChangeTab={handleSelectTab}
                    flat={activeFlat}
                    residentNameOverride={lang === 'bn' ? userProfile.nameBn : userProfile.name}
                    accountType={userProfile.accountType}
                    managedFlat={activeTenantFlat}
                    tenantBills={tenantBills}
                    tenantPastStays={tenantPastStays}
                    initialBillingSubTab={billingSubTabShortcut}
                    onPayTenantBill={handlePayTenantBill}
                    leaveNotices={leaveNotices}
                    onSubmitLeaveNotice={handleSubmitLeaveNotice}
                    ownerReviews={ownerReviews}
                    onSubmitReview={handleSubmitReview}
                    pendingOwnerAlerts={pendingOwnerAlerts}
                    lang={lang}
                    accent={accent}
                    density={density}
                    visitors={visitors}
                    onUpdateVisitorStatus={handleUpdateVisitorStatus}
                    guestPasses={guestPasses}
                    onCreateGuestPass={handleCreateGuestPass}
                    bills={bills}
                    onPayBill={handlePayBill}
                    staff={staff}
                    onToggleStaffNotify={handleToggleStaffNotify}
                    onAddStaff={handleAddStaff}
                    notices={notices}
                    polls={polls}
                    onVotePoll={handleVotePoll}
                    complaints={complaints}
                    onCreateComplaint={handleCreateComplaint}
                    onToast={showToast}
                  />
                ) : role === 'admin' ? (
                  <AdminScreens
                    activeTab={activeTab}
                    lang={lang}
                    accent={accent}
                    density={density}
                    flatPayments={flatPayments}
                    onRemindFlat={handleRemindFlat}
                    expenses={expenses}
                    onAddExpense={handleAddExpense}
                    guardLogs={guardLogs}
                    onPublishNotice={handlePublishNotice}
                    onPublishPoll={handlePublishPoll}
                    onToast={showToast}
                  />
                ) : (
                  <GuardScreens
                    activeTab={activeTab}
                    lang={lang}
                    accent={accent}
                    guestPasses={guestPasses}
                    onAddVisitorFromGuard={handleAddVisitorFromGuard}
                    onToast={showToast}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </main>

      {/* Always-Visible Pinned Android Bottom Navigation Dock (No Footer Below) */}
      <FloatingNavBar
        role={role}
        accountType={userProfile.accountType}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        lang={lang}
        accentColor={accent.primary}
        isGlass={theme === 'glass'}
      />

      {/* Animated Menu Hub Drawer */}
      <MenuHubDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        userProfile={userProfile}
        onOpenProfile={() => handleSelectTab('profile')}
        role={role}
        onChangeRole={handleRoleSwitch}
        flats={INITIAL_FLATS}
        activeFlatId={activeFlatId}
        onSelectFlat={setActiveFlatId}
        buildingProfile={buildingProfile}
        managedFlats={managedFlats}
        activeTenantFlat={activeTenantFlat}
        tenantPastStaysCount={tenantPastStays.length}
        onOpenFlatsMenu={() => handleSelectTab('flats')}
        onOpenPreviousHomes={handleOpenPreviousHomes}
        onLogout={() => {
          setStage('auth');
          showToast('Signed out');
        }}
        theme={theme}
        onChangeTheme={setTheme}
        accent={accent}
        onChangeAccent={setAccent}
        lang={lang}
        onChangeLang={setLang}
        density={density}
        onChangeDensity={setDensity}
        gateSound={gateSound}
        onToggleGateSound={() => {
          setGateSound((s) => !s);
          showToast(gateSound ? 'Gate alert sound muted' : 'Gate alert chime enabled');
        }}
        onSync={handleTriggerRefresh}
        onOpenKotlin={() => setKotlinSheetOpen(true)}
        onReplaySplash={() => setStage('splash')}
        onToast={showToast}
      />

      {/* Kotlin 2.0 + VS Code Source Modal Sheet */}
      <AnimatePresence>
        {kotlinSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setKotlinSheetOpen(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              className="relative z-10 w-full max-w-6xl h-[92dvh] sm:h-[86dvh] rounded-t-3xl sm:rounded-3xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setKotlinSheetOpen(false)}
                    aria-label="Return from Kotlin source"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <Code2 size={18} style={{ color: accent.primary }} />
                  <span className="text-sm font-bold font-display">
                    Native Android Kotlin Source & VS Code Setup
                  </span>
                </div>
              </div>
              <div className="android-scroll flex-1 p-5">
                <KotlinExplorer accent={accent} onToast={showToast} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Live Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-2xl bg-[#11161E] text-white px-4 py-2.5 text-xs font-semibold shadow-2xl border border-white/15 whitespace-nowrap"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

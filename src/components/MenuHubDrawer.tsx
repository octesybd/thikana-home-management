import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  Building,
  Building2,
  Check,
  ChevronRight,
  Code2,
  FileLock2,
  Globe,
  History,
  KeyRound,
  Layers,
  LifeBuoy,
  Lock,
  LogOut,
  Moon,
  Palette,
  Phone,
  RefreshCw,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  AccentPreset,
  BuildingProfile,
  DensityMode,
  FlatInfo,
  Language,
  ManagedFlat,
  ThemeMode,
  UserProfile,
  UserRole,
} from '../types/thikana';
import {
  ACCENT_PRESETS,
  COMMITTEE_DIRECTORY,
  EMERGENCY_CONTACTS_BD,
  LOCAL_VENDORS,
  VAULT_DOCUMENTS,
} from '../data/mockData';
import { formatBDT, getContrastText, t } from '../data/localization';
import { ThikanaLogo } from './ThikanaLogo';

interface MenuHubDrawerProps {
  open: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onOpenProfile: () => void;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  flats: FlatInfo[];
  activeFlatId: string;
  onSelectFlat: (id: string) => void;
  buildingProfile?: BuildingProfile;
  managedFlats?: ManagedFlat[];
  activeTenantFlat?: ManagedFlat | null;
  tenantPastStaysCount?: number;
  onOpenFlatsMenu?: () => void;
  onOpenPreviousHomes?: () => void;
  onLogout?: () => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  accent: AccentPreset;
  onChangeAccent: (preset: AccentPreset) => void;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  density: DensityMode;
  onChangeDensity: (density: DensityMode) => void;
  gateSound: boolean;
  onToggleGateSound: () => void;
  onSync: () => void;
  onOpenKotlin: () => void;
  onReplaySplash: () => void;
  onToast: (msg: string) => void;
}

type HubSubView = 'main' | 'directory' | 'vault' | 'rules' | 'support';

export function MenuHubDrawer({
  open,
  onClose,
  userProfile,
  onOpenProfile,
  role,
  onChangeRole,
  flats,
  activeFlatId,
  onSelectFlat,
  buildingProfile,
  managedFlats = [],
  activeTenantFlat = null,
  tenantPastStaysCount = 0,
  onOpenFlatsMenu,
  onOpenPreviousHomes,
  onLogout,
  theme,
  onChangeTheme,
  accent,
  onChangeAccent,
  lang,
  onChangeLang,
  density,
  onChangeDensity,
  gateSound,
  onToggleGateSound,
  onSync,
  onOpenKotlin,
  onReplaySplash,
  onToast,
}: MenuHubDrawerProps) {
  const [subView, setSubView] = useState<HubSubView>('main');
  const [supportMessage, setSupportMessage] = useState('');
  const activeFlat = flats.find((f) => f.id === activeFlatId) ?? flats[0];
  const btnTextColor = getContrastText(accent.primary);

  const isTenantAccount = userProfile.accountType === 'tenant';
  const isOwnerAccount = userProfile.accountType === 'owner';
  const occupiedCount = managedFlats.filter((f) => f.tenant !== null).length;
  const totalFlatsCount = Math.max(buildingProfile?.totalUnits ?? 0, managedFlats.length);

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.trim()) return;
    onToast(
      lang === 'bn'
        ? 'অক্টেসি সাপোর্ট টিকিট #OCT-419 জমা হয়েছে'
        : 'Octesy ITaaS Support Ticket #OCT-419 submitted'
    );
    setSupportMessage('');
    setSubView('main');
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-start">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '-100%', scale: 0.96 }}
            animate={{ x: 0, scale: 1 }}
            exit={{ x: '-100%', scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="relative z-10 flex h-full w-full max-w-[420px] flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] shadow-2xl border-r border-[var(--border-hairline)]"
          >
            {/* Top Drawer Header — single clean Return Icon */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <div className="flex items-center gap-3 min-w-0">
                <ThikanaLogo size={32} accentColor={accent.primary} />
                <div className="min-w-0">
                  <h2 className="text-base font-bold leading-tight truncate">
                    {subView === 'main'
                      ? t(lang, 'menuHub')
                      : subView === 'directory'
                      ? t(lang, 'societyDirectory')
                      : subView === 'vault'
                      ? t(lang, 'legalVault')
                      : subView === 'rules'
                      ? lang === 'bn'
                        ? 'ভবনের নিয়মাবলি'
                        : 'Building Rules & SOP'
                      : 'Octesy ITaaS Support'}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    Thikana · Powered by Octesy
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (subView !== 'main') {
                    setSubView('main');
                  } else {
                    onClose();
                  }
                }}
                aria-label={subView !== 'main' ? 'Return to menu' : 'Close menu'}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[var(--bg-elevated)] hover:opacity-85 transition-opacity shrink-0"
              >
                <ArrowLeft size={19} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="android-scroll flex-1 px-5 py-5 space-y-6">
              {subView === 'main' && (
                <>
                  {/* Identity & Role-Isolated Summary Card */}
                  <section className="rounded-2xl bg-[var(--bg-surface)] p-4 border border-[var(--border-hairline)] space-y-4">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProfile();
                      }}
                      className="w-full flex items-center gap-3.5 text-left rounded-xl p-1 -m-1 hover:bg-[var(--bg-elevated)]/60 transition-colors"
                    >
                      <img
                        src={userProfile.avatar}
                        alt={userProfile.name}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 rounded-2xl object-cover border border-[var(--border-hairline)] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold truncate">
                          {lang === 'bn' ? userProfile.nameBn : userProfile.name}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          {isTenantAccount
                            ? `${userProfile.username} · ${
                                activeTenantFlat
                                  ? `Flat ${activeTenantFlat.flatNumber}`
                                  : lang === 'bn'
                                  ? 'বাসা পরিবর্তনাধীন'
                                  : 'Between Homes'
                              }`
                            : isOwnerAccount
                            ? `${userProfile.username} · ${
                                lang === 'bn' ? 'প্রপার্টি মালিক' : 'Property Owner'
                              }`
                            : `${userProfile.username} · Flat ${activeFlat.flatNumber}`}
                        </p>
                      </div>
                      <ChevronRight size={16} className="text-[var(--text-secondary)] shrink-0" />
                    </button>

                    {/* TENANT VIEW: Strictly their active flat + Previous Houses link (No flat switcher, no role switcher) */}
                    {isTenantAccount && (
                      <div className="space-y-3 pt-1">
                        <div className="rounded-xl bg-[var(--bg-elevated)] p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                              <Lock size={12} />
                              <span>
                                {lang === 'bn' ? 'আমার বর্তমান ফ্ল্যাট' : 'My Active Flat'}
                              </span>
                            </span>
                            <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                              {lang === 'bn' ? 'মালিক নির্ধারিত' : 'Owner Managed'}
                            </span>
                          </div>

                          {activeTenantFlat ? (
                            <div className="space-y-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-sm font-bold">
                                  Flat {activeTenantFlat.flatNumber} ·{' '}
                                  {lang === 'bn'
                                    ? activeTenantFlat.buildingBn
                                    : activeTenantFlat.buildingName}
                                </span>
                                <span className="text-xs font-bold tabular-nums" style={{ color: accent.primary }}>
                                  {formatBDT(activeTenantFlat.recurringRent, lang)}
                                </span>
                              </div>
                              <p className="text-xs text-[var(--text-secondary)]">
                                Floor {activeTenantFlat.floor} · {activeTenantFlat.sqft} sqft · Owner:{' '}
                                {activeTenantFlat.ownerName}
                              </p>
                            </div>
                          ) : (
                            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                              {lang === 'bn'
                                ? 'বর্তমানে কোনো সক্রিয় ফ্ল্যাট বরাদ্দ নেই। পূর্বের বাসার তথ্য নিচে দেখুন।'
                                : 'No active flat assigned right now. View your archived past stays below.'}
                            </p>
                          )}
                        </div>

                        {onOpenPreviousHomes && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenPreviousHomes();
                            }}
                            className="w-full min-h-[44px] flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 text-left hover:opacity-90 transition-opacity"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <History size={16} style={{ color: accent.primary }} />
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">
                                  {lang === 'bn' ? 'পূর্বের বাসার ইতিহাস' : 'Previous Houses Archive'}
                                </div>
                                <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                                  {tenantPastStaysCount}{' '}
                                  {lang === 'bn' ? 'টি পূর্বের বাসা সংরক্ষিত' : 'past residences recorded'}
                                </div>
                              </div>
                            </div>
                            <ChevronRight size={15} className="text-[var(--text-secondary)] shrink-0" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* OWNER VIEW: Whole Building Card + Direct Jump to Flats & Tenants Menu (No Tenant Flat 4B Switcher!) */}
                    {isOwnerAccount && (
                      <div className="space-y-3 pt-1">
                        <div className="rounded-xl bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-xs font-bold">
                                <Building2 size={14} style={{ color: accent.primary }} />
                                <span className="truncate">
                                  {lang === 'bn'
                                    ? buildingProfile?.nameBn ?? 'গ্রিনভিউ হাইটস'
                                    : buildingProfile?.name ?? 'Greenview Heights'}
                                </span>
                              </div>
                              <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                                {lang === 'bn'
                                  ? buildingProfile?.addressBn ?? 'বাড়ি ১৪, ধানমন্ডি রোড ৯/এ, ঢাকা'
                                  : buildingProfile?.address ?? 'House 14, Dhanmondi Rd 9/A, Dhaka'}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[var(--border-hairline)]">
                            <div>
                              <div className="text-[10px] text-[var(--text-secondary)]">
                                {lang === 'bn' ? 'মোট ফ্ল্যাট' : 'Units'}
                              </div>
                              <div className="text-xs font-bold tabular-nums">{totalFlatsCount}</div>
                            </div>
                            <div>
                              <div className="text-[10px] text-[var(--text-secondary)]">
                                {lang === 'bn' ? 'ভাড়াটিয়া' : 'Tenants'}
                              </div>
                              <div className="text-xs font-bold tabular-nums">{occupiedCount}</div>
                            </div>
                            <div>
                              <div className="text-[10px] text-[var(--text-secondary)]">
                                {lang === 'bn' ? 'তলা' : 'Floors'}
                              </div>
                              <div className="text-xs font-bold tabular-nums">
                                {buildingProfile?.totalFloors ?? 6}
                              </div>
                            </div>
                          </div>
                        </div>

                        {onOpenFlatsMenu && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenFlatsMenu();
                            }}
                            className="w-full min-h-[44px] flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition-transform active:scale-[0.99]"
                            style={{ backgroundColor: accent.primary, color: btnTextColor }}
                          >
                            <span className="flex items-center gap-2">
                              <KeyRound size={15} />
                              <span>
                                {lang === 'bn'
                                  ? 'ফ্ল্যাট, ভাড়াটিয়া ও স্ক্রিনিং পরিচালনা'
                                  : 'Manage Flats, Tenants & Screening'}
                              </span>
                            </span>
                            <ChevronRight size={15} />
                          </button>
                        )}
                      </div>
                    )}

                    {/* ADMIN / GUARD VIEW: Unit Switcher */}
                    {!isTenantAccount && !isOwnerAccount && (
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                          {lang === 'bn' ? 'ভবন ইউনিট' : 'Active Unit'}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {flats.map((flat) => {
                            const selected = flat.id === activeFlatId;
                            return (
                              <button
                                key={flat.id}
                                type="button"
                                onClick={() => {
                                  onSelectFlat(flat.id);
                                  onToast(
                                    lang === 'bn'
                                      ? `ফ্ল্যাট ${flat.flatNumber} নির্বাচিত হয়েছে`
                                      : `Switched to Flat ${flat.flatNumber}`
                                  );
                                }}
                                className={`min-h-[44px] rounded-xl px-3 py-2 text-left text-xs transition-all border ${
                                  selected
                                    ? 'border-transparent shadow-sm'
                                    : 'bg-[var(--bg-elevated)] border-transparent text-[var(--text-primary)]'
                                }`}
                                style={
                                  selected
                                    ? { backgroundColor: accent.primary, color: btnTextColor }
                                    : undefined
                                }
                              >
                                <div className="font-bold">Flat {flat.flatNumber}</div>
                                <div className="opacity-85">
                                  {lang === 'bn' ? flat.ownershipBn : flat.ownership} · {flat.sqft} sqft
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Role Demo Switcher — Hidden for Tenants; crisp non-truncating labels for Owner/Admin/Guard */}
                    {!isTenantAccount && (
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                          {lang === 'bn' ? 'অ্যাক্টিভ পোর্টাল মোড' : 'Active Portal Mode'}
                        </p>
                        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1">
                          {(['resident', 'admin', 'guard'] as UserRole[]).map((r) => {
                            const active = role === r;
                            const label =
                              r === 'resident'
                                ? lang === 'bn'
                                  ? 'মালিক'
                                  : 'Owner'
                                : r === 'admin'
                                ? lang === 'bn'
                                  ? 'কমিটি'
                                  : 'Committee'
                                : lang === 'bn'
                                ? 'গার্ড'
                                : 'Guard';
                            return (
                              <button
                                key={r}
                                type="button"
                                onClick={() => {
                                  onChangeRole(r);
                                  onClose();
                                }}
                                className={`min-h-[40px] rounded-lg px-2 text-xs font-semibold transition-all whitespace-nowrap ${
                                  active
                                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </section>

                  {/* Building & Society Links */}
                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold text-[var(--text-secondary)] px-1">
                      {lang === 'bn' ? 'ভবন ও আইনি নথি' : 'Building, Society & Legal Vault'}
                    </h3>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setSubView('directory')}
                        className="w-full min-h-[56px] flex items-center justify-between px-4 py-3 text-left hover:bg-[var(--bg-elevated)]/60 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Building size={18} style={{ color: accent.primary }} />
                          <div>
                            <div className="text-sm font-semibold">{t(lang, 'societyDirectory')}</div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              Committee · Emergency 999 · Verified Vendors
                            </div>
                          </div>
                        </div>
                        <ChevronRight size={17} className="text-[var(--text-secondary)]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setSubView('vault')}
                        className="w-full min-h-[56px] flex items-center justify-between px-4 py-3 text-left hover:bg-[var(--bg-elevated)]/60 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <FileLock2 size={18} style={{ color: accent.primary }} />
                          <div>
                            <div className="text-sm font-semibold">{t(lang, 'legalVault')}</div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              DMP Form Kha · NID · Rental Deed
                            </div>
                          </div>
                        </div>
                        <ChevronRight size={17} className="text-[var(--text-secondary)]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setSubView('rules')}
                        className="w-full min-h-[56px] flex items-center justify-between px-4 py-3 text-left hover:bg-[var(--bg-elevated)]/60 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Shield size={18} style={{ color: accent.primary }} />
                          <div>
                            <div className="text-sm font-semibold">
                              {lang === 'bn' ? 'ভবনের নিয়মাবলি' : 'Society Rules & Gate Policy'}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              Quiet Hours · Rooftop · Generator Schedule
                            </div>
                          </div>
                        </div>
                        <ChevronRight size={17} className="text-[var(--text-secondary)]" />
                      </button>
                    </div>
                  </section>

                  {/* Preferences: Both Owners & Tenants can customize Theme & Accent; Density & Portal Controls stay Owner/Admin only */}
                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold text-[var(--text-secondary)] px-1">
                      {isTenantAccount
                        ? lang === 'bn'
                          ? 'থিম, ভাষা ও অ্যালার্ট'
                          : 'Theme, Language & Alerts'
                        : t(lang, 'customization')}
                    </h3>
                    <div className="rounded-2xl bg-[var(--bg-surface)] p-4 border border-[var(--border-hairline)] space-y-4">
                      {/* Theme Selector — Available for both Owner and Tenant */}
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] mb-2">
                          <Layers size={14} />
                          <span>{t(lang, 'themeLabel')}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1">
                          {(['dark', 'amoled', 'light', 'glass'] as ThemeMode[]).map((mode) => {
                            const active = theme === mode;
                            return (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => onChangeTheme(mode)}
                                className={`relative min-h-[38px] rounded-lg px-2 text-xs font-semibold capitalize flex items-center justify-center gap-1.5 transition-colors ${
                                  active
                                    ? 'text-[var(--text-primary)]'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {active && (
                                  <motion.span
                                    layoutId="drawer-theme-pill"
                                    transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                                    className="absolute inset-0 rounded-lg bg-[var(--bg-surface)] shadow-sm"
                                  />
                                )}
                                <span className="relative z-10 flex items-center gap-1.5">
                                  {mode === 'light' ? (
                                    <Sun size={13} />
                                  ) : mode === 'dark' ? (
                                    <Moon size={13} />
                                  ) : mode === 'amoled' ? (
                                    <Sparkles size={13} />
                                  ) : (
                                    <Layers size={13} />
                                  )}
                                  <span>
                                    {mode === 'amoled' ? 'AMOLED' : mode === 'glass' ? 'Glass' : mode}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Brand Accent Swatches */}
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] mb-2">
                          <Palette size={14} />
                          <span>{t(lang, 'accentLabel')}</span>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          {ACCENT_PRESETS.map((preset) => {
                            const selected = preset.id === accent.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => onChangeAccent(preset)}
                                className={`min-h-[42px] rounded-xl flex items-center justify-center border transition-transform active:scale-95 ${
                                  selected
                                    ? 'border-[var(--text-primary)] ring-2 ring-offset-1 ring-[#E5A93C]'
                                    : 'border-transparent'
                                }`}
                                style={{ backgroundColor: preset.primary }}
                                title={preset.name}
                              >
                                {selected && (
                                  <Check size={16} style={{ color: getContrastText(preset.primary) }} />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Language & Density (Density hidden for Tenant) */}
                      <div className={`grid gap-3 ${isTenantAccount ? 'grid-cols-1' : 'grid-cols-2'}`}>
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                            <Globe size={13} />
                            <span>{t(lang, 'languageLabel')}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                            <button
                              type="button"
                              onClick={() => onChangeLang('en')}
                              className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                                lang === 'en'
                                  ? 'bg-[var(--bg-surface)] shadow-sm'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              EN
                            </button>
                            <button
                              type="button"
                              onClick={() => onChangeLang('bn')}
                              className={`min-h-[36px] rounded-lg text-xs font-semibold font-bangla ${
                                lang === 'bn'
                                  ? 'bg-[var(--bg-surface)] shadow-sm'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              বাংলা
                            </button>
                          </div>
                        </div>

                        {!isTenantAccount && (
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                              <SlidersHorizontal size={13} />
                              <span>{t(lang, 'densityLabel')}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                              <button
                                type="button"
                                onClick={() => onChangeDensity('spacious')}
                                className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                                  density === 'spacious'
                                    ? 'bg-[var(--bg-surface)] shadow-sm'
                                    : 'text-[var(--text-secondary)]'
                                }`}
                              >
                                Spacious
                              </button>
                              <button
                                type="button"
                                onClick={() => onChangeDensity('compact')}
                                className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                                  density === 'compact'
                                    ? 'bg-[var(--bg-surface)] shadow-sm'
                                    : 'text-[var(--text-secondary)]'
                                }`}
                              >
                                Compact
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Gate Sound Toggle */}
                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-2.5">
                          <Bell size={16} style={{ color: accent.primary }} />
                          <span className="text-sm font-medium">{t(lang, 'gateSoundLabel')}</span>
                        </div>
                        <button
                          type="button"
                          onClick={onToggleGateSound}
                          aria-pressed={gateSound}
                          className="relative h-7 w-12 rounded-full transition-colors p-1"
                          style={{
                            backgroundColor: gateSound ? accent.primary : 'var(--bg-elevated)',
                          }}
                        >
                          <motion.span
                            animate={{ x: gateSound ? 20 : 0 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                            className="block h-5 w-5 rounded-full bg-white shadow-sm"
                          />
                        </button>
                      </div>
                    </div>
                  </section>

                  {/* Octesy Branding, Sync & Account Actions */}
                  <section className="rounded-2xl bg-[var(--bg-surface)] p-4 border border-[var(--border-hairline)] space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold">{t(lang, 'aboutOctesy')}</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Thikana Smart Living Suite · v1.0.0
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#EAB364]">OCTESY</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSync();
                        }}
                        className="min-h-[42px] flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 text-xs font-semibold hover:opacity-85 transition-opacity"
                      >
                        <RefreshCw size={14} />
                        <span>{lang === 'bn' ? 'সিঙ্ক ডেটা' : 'Sync Data'}</span>
                      </button>

                      {!isTenantAccount && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenKotlin();
                          }}
                          className="min-h-[42px] flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 text-xs font-semibold hover:opacity-85 transition-opacity"
                        >
                          <Code2 size={14} style={{ color: accent.primary }} />
                          <span>Kotlin Source</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setSubView('support')}
                        className="min-h-[42px] flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 text-xs font-semibold hover:opacity-85 transition-opacity"
                      >
                        <LifeBuoy size={15} />
                        <span>Support Ticket</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onReplaySplash();
                        }}
                        className="min-h-[42px] flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 text-xs font-semibold hover:opacity-85 transition-opacity"
                      >
                        <RotateCcw size={15} />
                        <span>Replay Intro</span>
                      </button>
                    </div>

                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLogout();
                        }}
                        className="w-full min-h-[42px] flex items-center justify-center gap-2 rounded-xl border border-[#DC2626]/30 text-[#DC2626] text-xs font-bold hover:bg-[#DC2626]/10 transition-colors"
                      >
                        <LogOut size={14} />
                        <span>{lang === 'bn' ? 'সাইন আউট' : 'Sign Out'}</span>
                      </button>
                    )}
                  </section>
                </>
              )}

              {subView === 'directory' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                      Emergency Helplines (Bangladesh)
                    </h3>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                      {EMERGENCY_CONTACTS_BD.map((c) => (
                        <div key={c.name} className="flex items-center justify-between px-4 py-3">
                          <div>
                            <div className="text-sm font-semibold">{c.name}</div>
                            <div className="text-xs text-[var(--text-secondary)]">{c.detail}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToast(`Dialing ${c.name} (${c.number})...`)}
                            className="min-h-[40px] flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#DC2626] bg-[#DC2626]/10"
                          >
                            <Phone size={13} />
                            <span className="tabular-nums">{c.number}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                      Executive Committee Directory
                    </h3>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                      {COMMITTEE_DIRECTORY.map((m) => (
                        <div key={m.name} className="flex items-center justify-between px-4 py-3">
                          <div>
                            <div className="text-sm font-semibold">{m.name}</div>
                            <div className="text-xs text-[var(--text-secondary)]">{m.role}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToast(`Calling ${m.name} (${m.phone})`)}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[var(--bg-elevated)]"
                          >
                            <Phone size={15} style={{ color: accent.primary }} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                      Verified Local Vendors
                    </h3>
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                      {LOCAL_VENDORS.map((v) => (
                        <div key={v.id} className="flex items-center justify-between px-4 py-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <Wrench size={14} style={{ color: accent.primary }} />
                              <span className="text-sm font-semibold">{v.name}</span>
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                              {lang === 'bn' ? v.tradeBn : v.trade} · {v.rating}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToast(`Vendor request sent to ${v.name}`)}
                            className="min-h-[40px] rounded-xl px-3 text-xs font-semibold text-white"
                            style={{ backgroundColor: accent.primary }}
                          >
                            Call
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {subView === 'vault' && (
                <div className="space-y-4">
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Encrypted vault storing Dhaka Metropolitan Police (DMP) Tenant Information Form
                    (Form Kha), NID copies, and apartment lease documents for quick verification.
                  </p>
                  <div className="space-y-3">
                    {VAULT_DOCUMENTS.map((doc) => (
                      <div
                        key={doc.id}
                        className="rounded-2xl bg-[var(--bg-surface)] p-4 border border-[var(--border-hairline)] flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#16A34A]">
                            <UserCheck size={14} />
                            <span>{doc.status}</span>
                          </div>
                          <h4 className="text-sm font-bold">
                            {lang === 'bn' ? doc.titleBn : doc.title}
                          </h4>
                          <p className="text-xs font-mono-tabular text-[var(--text-secondary)]">
                            {doc.docNumber}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">{doc.updatedAt}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToast(`Opened ${doc.docNumber} preview`)}
                          className="min-h-[40px] rounded-xl px-3 text-xs font-semibold bg-[var(--bg-elevated)] shrink-0"
                        >
                          View
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {subView === 'rules' && (
                <div className="rounded-2xl bg-[var(--bg-surface)] p-4 border border-[var(--border-hairline)] space-y-3 text-sm">
                  <h4 className="font-bold">
                    {buildingProfile?.name ?? 'Greenview Heights'} Society Guidelines
                  </h4>
                  <ul className="space-y-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    <li>1. Main gate locks at 11:30 PM; night guard verification mandatory after hours.</li>
                    <li>2. Heavy renovation drilling permitted strictly 10:00 AM – 5:00 PM (Sun–Thu).</li>
                    <li>3. Rooftop community space bookings must conclude by 10:00 PM.</li>
                    <li>4. Monthly service charges due by the 10th of each month via bKash/Nagad/Card.</li>
                    <li>5. All domestic help & drivers require active NID verification at the Gate Desk.</li>
                    <li>
                      6. Standard move-out notice policy: minimum{' '}
                      {buildingProfile?.defaultLeaveMonths ?? 2} months advance notice after clearing dues.
                    </li>
                  </ul>
                </div>
              )}

              {subView === 'support' && (
                <form onSubmit={handleSupportSubmit} className="space-y-4">
                  <div className="rounded-2xl bg-[var(--bg-surface)] p-4 border border-[var(--border-hairline)] space-y-3">
                    <h4 className="text-sm font-bold">Octesy ITaaS Priority Desk</h4>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Need help with Thikana billing integration, intercom hardware, or society
                      onboarding? Send a direct ticket to Octesy Engineering.
                    </p>
                    <textarea
                      rows={4}
                      value={supportMessage}
                      onChange={(e) => setSupportMessage(e.target.value)}
                      placeholder="Describe your request or building ID..."
                      className="w-full rounded-xl bg-[var(--bg-elevated)] p-3 text-sm outline-none border border-[var(--border-hairline)] focus:border-[#0D6E5E]"
                    />
                    <button
                      type="submit"
                      className="w-full min-h-[44px] rounded-xl text-sm font-semibold"
                      style={{ backgroundColor: accent.primary, color: btnTextColor }}
                    >
                      Submit Ticket to Octesy
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

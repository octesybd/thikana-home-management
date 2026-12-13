import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  Building2,
  Camera,
  Check,
  ChevronRight,
  Code2,
  CreditCard,
  FileLock2,
  Globe,
  History,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Mail,
  Moon,
  Palette,
  Pencil,
  Phone,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  UserCheck,
} from 'lucide-react';
import {
  AccentPreset,
  AccountType,
  BuildingProfile,
  DensityMode,
  FlatInfo,
  Language,
  ManagedFlat,
  TenantResidenceHistory,
  ThemeMode,
  UserProfile,
} from '../types/thikana';
import {
  ACCENT_PRESETS,
  GUARD_AVATAR,
  TARIQ_AVATAR,
  VISITOR_AVATAR,
} from '../data/mockData';
import { formatBDT, getContrastText, t } from '../data/localization';

interface ProfileScreenProps {
  user: UserProfile;
  onUpdateUser: (next: UserProfile) => void;
  onSwitchAccountType: (type: AccountType) => void;
  buildingProfile?: BuildingProfile;
  managedFlats?: ManagedFlat[];
  activeTenantFlat?: ManagedFlat | null;
  tenantPastStays?: TenantResidenceHistory[];
  onOpenFlatsMenu?: () => void;
  onOpenPreviousHomes?: () => void;
  flats: FlatInfo[];
  activeFlatId: string;
  onSelectFlat: (id: string) => void;
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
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
  onReplayWelcome: () => void;
  onResetDemoData?: () => void;
  onLogout: () => void;
  onToast: (msg: string) => void;
}

const PRESET_AVATARS = [
  { id: 'resident', label: 'Resident', src: TARIQ_AVATAR },
  { id: 'guest', label: 'Portrait', src: VISITOR_AVATAR },
  { id: 'officer', label: 'Officer', src: GUARD_AVATAR },
];

export function ProfileScreen({
  user,
  onUpdateUser,
  onSwitchAccountType,
  buildingProfile,
  managedFlats = [],
  activeTenantFlat = null,
  tenantPastStays = [],
  onOpenFlatsMenu,
  onOpenPreviousHomes,
  flats,
  activeFlatId,
  onSelectFlat,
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
  onReplayWelcome,
  onResetDemoData,
  onLogout,
  onToast,
}: ProfileScreenProps) {
  const btnTextColor = getContrastText(accent.primary);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isOwner = user.accountType === 'owner';
  const isTenant = user.accountType === 'tenant';

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [nameInput, setNameInput] = useState(user.name);
  const [usernameInput, setUsernameInput] = useState(user.username);
  const [bioInput, setBioInput] = useState(user.bio);
  const [phoneInput, setPhoneInput] = useState(user.phone);
  const [emailInput, setEmailInput] = useState(user.email);
  const [avatarInput, setAvatarInput] = useState(user.avatar);
  const [biometricLock, setBiometricLock] = useState(true);

  const openEditor = () => {
    if (isTenant) {
      onToast('Tenant flat & account settings are managed by your flat owner');
      return;
    }
    setNameInput(user.name);
    setUsernameInput(user.username);
    setBioInput(user.bio);
    setPhoneInput(user.phone);
    setEmailInput(user.email);
    setAvatarInput(user.avatar);
    setEditModalOpen(true);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onToast('Please choose an image smaller than 4 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarInput(reader.result);
        onToast('Photo ready — save profile to apply');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const rawHandle = usernameInput.trim().replace(/\s+/g, '.');
    const cleanUsername = rawHandle
      ? rawHandle.startsWith('@')
        ? rawHandle.toLowerCase()
        : `@${rawHandle.toLowerCase()}`
      : user.username;
    const cleanName = nameInput.trim() || user.name;

    onUpdateUser({
      ...user,
      name: cleanName,
      nameBn: cleanName === DEFAULT_RESIDENT_FALLBACK ? user.nameBn : cleanName,
      username: cleanUsername,
      bio: bioInput.trim(),
      phone: phoneInput.trim() || user.phone,
      email: emailInput.trim() || user.email,
      avatar: avatarInput || user.avatar,
    });
    setEditModalOpen(false);
    onToast(lang === 'bn' ? 'প্রোফাইল আপডেট হয়েছে' : 'Profile updated');
  };

  const occupiedCount = managedFlats.filter((f) => f.tenant !== null).length;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5"
      >
        {/* Left Column: Strictly Scoped Identity Card */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-5">
            {isTenant ? (
              <div className="flex items-start gap-4">
                <img
                  src={user.avatar}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="h-18 w-18 rounded-2xl object-cover border-2 shrink-0"
                  style={{ borderColor: accent.primary }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: accent.primary }}
                    >
                      Verified Tenant
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center gap-1">
                      <Lock size={11} />
                      <span>Read-Only</span>
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold font-display truncate mt-0.5">
                    {lang === 'bn' ? user.nameBn : user.name}
                  </h2>
                  <p className="text-xs font-mono-tabular text-[var(--text-secondary)] truncate">
                    {user.username}
                  </p>
                  {user.bio && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1.5 line-clamp-2 leading-relaxed">
                      {user.bio}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={openEditor}
                className="w-full text-left flex items-start gap-4 rounded-2xl p-2 -m-2 hover:bg-[var(--bg-elevated)]/60 transition-colors group"
              >
                <div className="relative shrink-0">
                  <img
                    src={user.avatar}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-18 w-18 rounded-2xl object-cover border-2"
                    style={{ borderColor: accent.primary }}
                  />
                  <span
                    className="absolute -bottom-1.5 -right-1.5 h-7 w-7 rounded-xl flex items-center justify-center shadow-md border border-[var(--bg-surface)] transition-transform group-hover:scale-105"
                    style={{ backgroundColor: accent.primary, color: btnTextColor }}
                  >
                    <Camera size={13} />
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: accent.primary }}
                    >
                      {isOwner ? 'Property Owner Account' : `${user.accountType} Account`}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center gap-1 group-hover:text-[var(--text-primary)]">
                      <Pencil size={11} />
                      <span>Edit</span>
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold font-display truncate mt-0.5">
                    {lang === 'bn' ? user.nameBn : user.name}
                  </h2>
                  <p className="text-xs font-mono-tabular text-[var(--text-secondary)] truncate">
                    {user.username}
                  </p>
                  {user.bio && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1.5 line-clamp-2 leading-relaxed">
                      {user.bio}
                    </p>
                  )}
                </div>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-3 flex items-center gap-2">
                <ShieldCheck size={16} className="text-[#16A34A] shrink-0" />
                <div>
                  <div className="font-bold">NID Verified</div>
                  <div className="text-[var(--text-secondary)]">Smart Card</div>
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-3 flex items-center gap-2">
                <FileLock2 size={16} style={{ color: accent.primary }} className="shrink-0" />
                <div>
                  <div className="font-bold">
                    {isOwner ? 'Owner Deed' : 'DMP Form Kha'}
                  </div>
                  <div className="text-[var(--text-secondary)]">Verified</div>
                </div>
              </div>
            </div>

            {/* TENANT VIEW: Strictly their Respective Current Flat (Read-Only) */}
            {isTenant && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">
                    My Respective Flat
                  </p>
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center gap-1">
                    <Lock size={11} />
                    <span>Set by Owner</span>
                  </span>
                </div>

                {activeTenantFlat ? (
                  <div className="rounded-2xl bg-[var(--bg-elevated)] p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-extrabold text-sm">
                        <Building2 size={15} style={{ color: accent.primary }} />
                        <span>
                          Flat {activeTenantFlat.flatNumber} · {activeTenantFlat.buildingName}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                      <div>
                        <span className="text-[var(--text-secondary)]">Floor & Size</span>
                        <div className="font-bold mt-0.5 tabular-nums">
                          Floor {activeTenantFlat.floor} · {activeTenantFlat.sqft} sq ft
                        </div>
                      </div>
                      <div>
                        <span className="text-[var(--text-secondary)]">Property Owner</span>
                        <div className="font-bold mt-0.5">{activeTenantFlat.ownerName}</div>
                      </div>
                      <div>
                        <span className="text-[var(--text-secondary)]">Monthly Rent</span>
                        <div className="font-bold mt-0.5 tabular-nums">
                          {formatBDT(activeTenantFlat.recurringRent, lang)}
                        </div>
                      </div>
                      <div>
                        <span className="text-[var(--text-secondary)]">Leave Notice Policy</span>
                        <div className="font-bold mt-0.5 text-[#EAB364]">
                          {activeTenantFlat.leaveNoticeMonths} Months Min
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)]">
                    No active flat currently assigned. Previous stays remain archived below.
                  </div>
                )}

                {tenantPastStays.length > 0 && onOpenPreviousHomes && (
                  <button
                    type="button"
                    onClick={onOpenPreviousHomes}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-xs font-bold flex items-center justify-between hover:opacity-85 transition-opacity"
                  >
                    <span className="flex items-center gap-2">
                      <History size={15} style={{ color: accent.primary }} />
                      <span>Previous Houses ({tenantPastStays.length})</span>
                    </span>
                    <ChevronRight size={15} className="text-[var(--text-secondary)]" />
                  </button>
                )}
              </div>
            )}

            {/* OWNER VIEW: Only Owner Building Ownership Summary (NO Tenant details here) */}
            {isOwner && (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  My Owned Property
                </p>
                <div className="rounded-2xl bg-[var(--bg-elevated)] p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-extrabold text-sm">
                      <Building2 size={15} style={{ color: accent.primary }} />
                      <span>{buildingProfile?.name ?? 'Greenview Heights'}</span>
                    </div>
                    <span className="font-semibold text-[#16A34A]">Owner</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {buildingProfile?.address ?? 'House 14, Dhanmondi Road 9/A, Dhaka 1209'}
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                    <div>
                      <span className="text-[var(--text-secondary)]">Residence</span>
                      <div className="font-bold mt-0.5">Flat 5A (Owner)</div>
                    </div>
                    <div>
                      <span className="text-[var(--text-secondary)]">Rental Flats</span>
                      <div className="font-bold mt-0.5 tabular-nums">
                        {occupiedCount}/{managedFlats.length} Occupied
                      </div>
                    </div>
                    <div>
                      <span className="text-[var(--text-secondary)]">Floors</span>
                      <div className="font-bold mt-0.5 tabular-nums">
                        {buildingProfile?.totalFloors ?? 6} Floors
                      </div>
                    </div>
                  </div>
                </div>

                {onOpenFlatsMenu && (
                  <button
                    type="button"
                    onClick={onOpenFlatsMenu}
                    className="w-full min-h-[44px] rounded-xl px-4 text-xs font-extrabold flex items-center justify-between"
                    style={{ backgroundColor: accent.primary, color: btnTextColor }}
                  >
                    <span>Manage All Flats, Tenants & Building</span>
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>
            )}

            {/* ADMIN / GUARD VIEW: Portal Role Switcher & Owned Flats */}
            {!isTenant && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  Switch Portal Role
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'owner', label: 'Owner' },
                      { id: 'admin', label: 'Committee' },
                      { id: 'guard', label: 'Guard' },
                    ] as const
                  ).map((opt) => {
                    const active = user.accountType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onSwitchAccountType(opt.id);
                          onToast(`Switched to ${opt.label}`);
                        }}
                        className={`min-h-[42px] rounded-xl px-2 text-xs font-bold border transition-all whitespace-nowrap ${
                          active
                            ? 'border-transparent'
                            : 'bg-[var(--bg-elevated)] border-transparent text-[var(--text-primary)]'
                        }`}
                        style={
                          active ? { backgroundColor: accent.primary, color: btnTextColor } : undefined
                        }
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Admin/Guard Flat Selector (Owners only see owner-occupied units, never Tenant units) */}
            {!isTenant && !isOwner && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  Building Units
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {flats.map((f) => {
                    const selected = f.id === activeFlatId;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          onSelectFlat(f.id);
                          onToast(`Selected Flat ${f.flatNumber}`);
                        }}
                        className={`min-h-[48px] rounded-xl p-2.5 text-left text-xs border transition-all bg-[var(--bg-elevated)] ${
                          selected ? '' : 'border-transparent'
                        }`}
                        style={selected ? { borderColor: accent.primary } : undefined}
                      >
                        <div className="font-bold flex items-center gap-1.5">
                          <Building2 size={13} style={{ color: accent.primary }} />
                          <span>Flat {f.flatNumber}</span>
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {f.ownership} · {f.sqft} sqft
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Contact Details & Preferences */}
        <div className="lg:col-span-7 space-y-5">
          {/* Account Details Card */}
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck size={18} style={{ color: accent.primary }} />
                <h3 className="text-base font-bold">
                  {isOwner ? 'Owner Profile & Contact' : isTenant ? 'Tenant Identity (Owner Managed)' : 'Profile & Contact'}
                </h3>
              </div>
              {!isTenant ? (
                <button
                  type="button"
                  onClick={openEditor}
                  className="min-h-[36px] rounded-xl px-3.5 text-xs font-bold flex items-center gap-1.5"
                  style={{ backgroundColor: accent.primary, color: btnTextColor }}
                >
                  <Pencil size={13} />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <span className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Lock size={13} />
                  <span>Locked by Owner</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5">
                <div className="text-[var(--text-secondary)]">Email</div>
                <div className="font-bold mt-0.5 flex items-center gap-1.5 truncate">
                  <Mail size={13} style={{ color: accent.primary }} className="shrink-0" />
                  <span className="truncate">{user.email}</span>
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5">
                <div className="text-[var(--text-secondary)]">Phone</div>
                <div className="font-bold mt-0.5 flex items-center gap-1.5">
                  <Phone size={13} style={{ color: accent.primary }} className="shrink-0" />
                  <span>{user.phone}</span>
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5">
                <div className="text-[var(--text-secondary)]">
                  {isTenant ? 'Assigned Flat' : 'Username'}
                </div>
                <div className="font-bold font-mono-tabular mt-0.5 truncate">
                  {isTenant && activeTenantFlat
                    ? `Flat ${activeTenantFlat.flatNumber} · ${activeTenantFlat.buildingName}`
                    : user.username}
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5">
                <div className="text-[var(--text-secondary)]">
                  {isTenant ? 'Security Deposit Held' : 'Linked Payment Wallet'}
                </div>
                <div className="font-bold mt-0.5 flex items-center gap-1.5">
                  <CreditCard size={13} style={{ color: accent.primary }} className="shrink-0" />
                  <span className="tabular-nums">
                    {isTenant && activeTenantFlat
                      ? formatBDT(activeTenantFlat.securityDeposit ?? activeTenantFlat.recurringRent * 2, lang)
                      : 'bKash · 01711-***922'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Preferences Card — Owners & Tenants can both customize display Theme & Accent; lease/payment settings remain locked for Tenants */}
          {isTenant ? (
            <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold">Theme & Language</h3>
                <span className="text-xs text-[var(--text-secondary)] flex items-center gap-1">
                  <Lock size={12} />
                  <span>Payment terms controlled by Owner</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2 flex items-center gap-1.5">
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
                              layoutId="tenant-profile-theme-pill"
                              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                              className="absolute inset-0 rounded-lg bg-[var(--bg-surface)] shadow-sm"
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-1.5">
                            {mode === 'light' ? (
                              <Sun size={12} />
                            ) : mode === 'dark' ? (
                              <Moon size={12} />
                            ) : mode === 'amoled' ? (
                              <Sparkles size={12} />
                            ) : (
                              <Layers size={12} />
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

                <div>
                  <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2 flex items-center gap-1.5">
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
                          className={`min-h-[40px] rounded-xl flex items-center justify-center border transition-transform active:scale-95 ${
                            selected ? 'border-white ring-2 ring-white/40' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: preset.primary }}
                          title={preset.name}
                        >
                          {selected && (
                            <Check size={15} style={{ color: getContrastText(preset.primary) }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Globe size={15} style={{ color: accent.primary }} />
                    <span>Language ({lang === 'en' ? 'English' : 'বাংলা'})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeLang(lang === 'en' ? 'bn' : 'en')}
                    className="rounded-lg bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold"
                  >
                    {lang === 'en' ? 'বাংলা' : 'EN'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onSync}
                  className="min-h-[48px] rounded-2xl bg-[var(--bg-elevated)] px-4 text-xs font-bold flex items-center justify-center gap-2 hover:opacity-85"
                >
                  <RefreshCw size={15} />
                  <span>Refresh Lease & Bills</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[46px] rounded-xl bg-[#EF4444]/15 text-[#EF4444] px-4 text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#EF4444]/20"
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>

              <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                <span>Thikana v1.0.0 · Powered by Octesy</span>
                {onResetDemoData && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirmReset) {
                        setConfirmReset(true);
                        return;
                      }
                      setConfirmReset(false);
                      onResetDemoData();
                    }}
                    className="font-bold hover:underline"
                    style={{ color: confirmReset ? '#EF4444' : accent.primary }}
                  >
                    {confirmReset ? 'Tap again to confirm reset' : 'Reset Demo Data'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4">
              <h3 className="text-base font-bold">{t(lang, 'customization')}</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2 flex items-center gap-1.5">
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
                              layoutId="owner-profile-theme-pill"
                              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                              className="absolute inset-0 rounded-lg bg-[var(--bg-surface)] shadow-sm"
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-1.5">
                            {mode === 'light' ? (
                              <Sun size={12} />
                            ) : mode === 'dark' ? (
                              <Moon size={12} />
                            ) : mode === 'amoled' ? (
                              <Sparkles size={12} />
                            ) : (
                              <Layers size={12} />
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

                <div>
                  <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2 flex items-center gap-1.5">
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
                          className={`min-h-[40px] rounded-xl flex items-center justify-center border transition-transform active:scale-95 ${
                            selected ? 'border-white ring-2 ring-white/40' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: preset.primary }}
                          title={preset.name}
                        >
                          {selected && (
                            <Check size={15} style={{ color: getContrastText(preset.primary) }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Globe size={15} style={{ color: accent.primary }} />
                    <span>Language ({lang === 'en' ? 'English' : 'বাংলা'})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeLang(lang === 'en' ? 'bn' : 'en')}
                    className="rounded-lg bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold"
                  >
                    {lang === 'en' ? 'বাংলা' : 'EN'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Bell size={15} style={{ color: accent.primary }} />
                    <span>Gate Alert Chime</span>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleGateSound}
                    className="rounded-lg px-3 py-1.5 text-xs font-bold"
                    style={{
                      backgroundColor: gateSound ? accent.primary : '#64748B',
                      color: gateSound ? btnTextColor : '#FFFFFF',
                    }}
                  >
                    {gateSound ? 'Enabled' : 'Muted'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <KeyRound size={15} style={{ color: accent.primary }} />
                    <span>Biometric App Lock</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBiometricLock((b) => !b);
                      onToast(biometricLock ? 'Biometric lock disabled' : 'Fingerprint lock enabled');
                    }}
                    className="rounded-lg bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold"
                  >
                    {biometricLock ? 'Active' : 'Off'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3">
                  <span className="text-xs font-semibold">Card Density</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeDensity(density === 'spacious' ? 'compact' : 'spacious')
                    }
                    className="rounded-lg bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold capitalize"
                  >
                    {density}
                  </button>
                </div>
              </div>

              {/* Utility & Developer Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={onSync}
                  className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-4 text-xs font-bold flex items-center justify-center gap-2 hover:opacity-85"
                >
                  <RefreshCw size={15} />
                  <span>Sync Building Data</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenKotlin}
                  className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-4 text-xs font-bold flex items-center justify-center gap-2 hover:opacity-85"
                >
                  <Code2 size={15} style={{ color: accent.primary }} />
                  <span>Kotlin 2.0 Source & VS Code</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onReplayWelcome}
                  className="min-h-[44px] flex-1 rounded-xl bg-[var(--bg-elevated)] px-4 text-xs font-bold flex items-center justify-center gap-2 hover:opacity-85"
                >
                  <RotateCcw size={15} />
                  <span>Welcome Screen</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="min-h-[44px] flex-1 rounded-xl bg-[#EF4444]/15 text-[#EF4444] px-4 text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#EF4444]/20"
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </div>

              <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                <span>Thikana v1.0.0 · Powered by Octesy</span>
                {onResetDemoData && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirmReset) {
                        setConfirmReset(true);
                        return;
                      }
                      setConfirmReset(false);
                      onResetDemoData();
                    }}
                    className="font-bold hover:underline"
                    style={{ color: confirmReset ? '#EF4444' : accent.primary }}
                  >
                    {confirmReset ? 'Tap again to confirm reset' : 'Reset Demo Data'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Full Profile Edit Modal Sheet (Owner / Admin / Guard only) */}
      <AnimatePresence>
        {editModalOpen && !isTenant && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditModalOpen(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSaveProfile}
              initial={{ y: 40, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className="relative z-10 w-full max-w-md max-h-[92dvh] rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)] shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(false)}
                    aria-label="Return to profile"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center hover:opacity-85 transition-opacity"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <h3 className="text-base font-extrabold font-display">Edit Owner Profile</h3>
                </div>
                <button
                  type="submit"
                  className="min-h-[36px] rounded-xl px-4 text-xs font-extrabold"
                  style={{ backgroundColor: accent.primary, color: btnTextColor }}
                >
                  Save
                </button>
              </div>

              <div className="android-scroll flex-1 p-5 space-y-4">
                <div className="flex flex-col items-center space-y-3">
                  <div className="relative">
                    <img
                      src={avatarInput}
                      alt={nameInput}
                      referrerPolicy="no-referrer"
                      className="h-24 w-24 rounded-3xl object-cover border-2"
                      style={{ borderColor: accent.primary }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Upload profile picture"
                      className="absolute -bottom-2 -right-2 h-9 w-9 rounded-xl flex items-center justify-center shadow-lg border-2 border-[var(--bg-surface)]"
                      style={{ backgroundColor: accent.primary, color: btnTextColor }}
                    >
                      <Camera size={16} />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[36px] rounded-xl bg-[var(--bg-elevated)] px-3 text-xs font-semibold flex items-center gap-1.5 hover:opacity-85"
                    >
                      <Upload size={13} />
                      <span>Upload Photo</span>
                    </button>
                    {PRESET_AVATARS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setAvatarInput(preset.src)}
                        className={`h-9 w-9 rounded-xl overflow-hidden border-2 transition-transform active:scale-95 ${
                          avatarInput === preset.src
                            ? 'ring-2 ring-offset-1 ring-[#10B981]'
                            : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                        style={
                          avatarInput === preset.src ? { borderColor: accent.primary } : undefined
                        }
                        title={preset.label}
                      >
                        <img
                          src={preset.src}
                          alt={preset.label}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1.5 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Full Name</span>
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Your full name"
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3.5 text-sm outline-none focus:border-[#10B981]"
                  />
                </label>

                <label className="block space-y-1.5 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Username</span>
                  <input
                    type="text"
                    required
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="@username"
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3.5 text-sm font-mono-tabular outline-none focus:border-[#10B981]"
                  />
                </label>

                <label className="block space-y-1.5 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Bio</span>
                  <textarea
                    rows={3}
                    value={bioInput}
                    onChange={(e) => setBioInput(e.target.value)}
                    placeholder="Short bio about your building or role..."
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3.5 text-sm outline-none focus:border-[#10B981] resize-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1.5 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">Phone</span>
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="+880 17..."
                      className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3.5 text-sm outline-none focus:border-[#10B981]"
                    />
                  </label>
                  <label className="block space-y-1.5 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">Email</span>
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="octesy@email.com"
                      className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3.5 text-sm outline-none focus:border-[#10B981]"
                    />
                  </label>
                </div>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

const DEFAULT_RESIDENT_FALLBACK = 'Tariq Hasan';

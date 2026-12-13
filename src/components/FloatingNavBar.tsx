import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Building2,
  ClipboardCheck,
  Clock,
  Home,
  KeyRound,
  Package,
  PieChart,
  QrCode,
  Receipt,
  Search,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { AccountType, Language, UserRole } from '../types/thikana';
import { getContrastText, t } from '../data/localization';

export interface NavTabItem {
  id: string;
  labelKey: string;
  icon: typeof Home;
}

export const ROLE_TABS: Record<UserRole, NavTabItem[]> = {
  resident: [
    { id: 'home', labelKey: 'tabHome', icon: Home },
    { id: 'gate', labelKey: 'tabGate', icon: Search },
    { id: 'dashboard', labelKey: 'tabDashboard', icon: PieChart },
    { id: 'billing', labelKey: 'tabBilling', icon: Clock },
    { id: 'profile', labelKey: 'tabProfile', icon: User },
  ],
  admin: [
    { id: 'overview', labelKey: 'tabAdminOverview', icon: BarChart3 },
    { id: 'ledger', labelKey: 'tabAdminLedger', icon: Receipt },
    { id: 'bills', labelKey: 'tabAdminBills', icon: Building2 },
    { id: 'staff', labelKey: 'tabAdminStaff', icon: Users },
    { id: 'profile', labelKey: 'tabProfile', icon: User },
  ],
  guard: [
    { id: 'entry', labelKey: 'tabGuardEntry', icon: UserPlus },
    { id: 'delivery', labelKey: 'tabGuardDelivery', icon: Package },
    { id: 'scan', labelKey: 'tabGuardScan', icon: QrCode },
    { id: 'patrol', labelKey: 'tabGuardPatrol', icon: ClipboardCheck },
    { id: 'profile', labelKey: 'tabProfile', icon: User },
  ],
};

export function getTabsForAccount(role: UserRole, accountType?: AccountType): NavTabItem[] {
  if (role !== 'resident') return ROLE_TABS[role];
  if (accountType === 'owner') {
    return [
      { id: 'home', labelKey: 'tabHome', icon: Home },
      { id: 'flats', labelKey: 'tabFlats', icon: KeyRound },
      { id: 'dashboard', labelKey: 'tabDashboard', icon: PieChart },
      { id: 'billing', labelKey: 'tabBilling', icon: Clock },
      { id: 'profile', labelKey: 'tabProfile', icon: User },
    ];
  }
  if (accountType === 'tenant') {
    return [
      { id: 'home', labelKey: 'tabHome', icon: Home },
      { id: 'gate', labelKey: 'tabGate', icon: Search },
      { id: 'dashboard', labelKey: 'tabDashboard', icon: PieChart },
      { id: 'billing', labelKey: 'tabLease', icon: Receipt },
      { id: 'profile', labelKey: 'tabProfile', icon: User },
    ];
  }
  return ROLE_TABS.resident;
}

interface FloatingNavBarProps {
  role: UserRole;
  accountType?: AccountType;
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  lang: Language;
  accentColor: string;
  isGlass?: boolean;
}

export function FloatingNavBar({
  role,
  accountType,
  activeTab,
  onSelectTab,
  lang,
  accentColor,
  isGlass = false,
}: FloatingNavBarProps) {
  const tabs = getTabsForAccount(role, accountType);
  const activeText = getContrastText(accentColor);

  const handleSelect = (id: string) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(8);
    }
    onSelectTab(id);
  };

  return (
    <div
      className={`shrink-0 z-30 w-full px-3 pb-3 pt-1.5 ${
        isGlass
          ? 'bg-gradient-to-t from-[#050914]/70 via-[#050914]/25 to-transparent'
          : 'bg-gradient-to-t from-[var(--bg-canvas)] via-[var(--bg-canvas)]/90 to-transparent'
      }`}
    >
      <nav
        aria-label="Android bottom navigation"
        className={`mx-auto flex w-full max-w-[440px] items-center justify-between gap-1 rounded-full backdrop-blur-2xl p-1.5 shadow-[0_18px_45px_-10px_rgba(0,0,0,0.65)] transition-colors ${
          isGlass
            ? 'bg-white/10 border border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_18px_45px_-10px_rgba(0,0,0,0.65)]'
            : 'bg-[#121720]/95 border border-white/10'
        }`}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelect(tab.id)}
              className={`relative min-h-[44px] flex items-center justify-center gap-1.5 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isActive ? 'px-3.5 flex-[1.5]' : 'px-2 flex-1'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="thikana-nav-pill"
                  transition={{
                    type: 'spring',
                    stiffness: 260,
                    damping: 24,
                    mass: 0.8,
                  }}
                  className="absolute inset-0 rounded-full shadow-sm"
                  style={{ backgroundColor: accentColor }}
                />
              )}

              <motion.span
                animate={isActive ? { scale: 1.08 } : { scale: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                className="relative z-10 flex items-center justify-center shrink-0"
                style={{
                  color: isActive ? activeText : 'rgba(248, 250, 252, 0.56)',
                }}
              >
                <Icon size={19} strokeWidth={isActive ? 2.3 : 1.75} />
              </motion.span>

              <AnimatePresence initial={false} mode="popLayout">
                {isActive && (
                  <motion.span
                    key={tab.id}
                    initial={{ opacity: 0, width: 0, x: -4 }}
                    animate={{ opacity: 1, width: 'auto', x: 0 }}
                    exit={{ opacity: 0, width: 0, x: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="relative z-10 overflow-hidden whitespace-nowrap text-xs font-bold tracking-tight"
                    style={{ color: activeText }}
                  >
                    {t(lang, tab.labelKey)}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

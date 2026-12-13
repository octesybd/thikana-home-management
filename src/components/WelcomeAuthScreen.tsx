import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { AccountType, Language, UserProfile } from '../types/thikana';
import { TARIQ_AVATAR } from '../data/mockData';
import { ThikanaLogo } from './ThikanaLogo';

interface TenantLoginHint {
  email: string;
  name: string;
  flatNumber: string;
}

interface WelcomeAuthScreenProps {
  initialStep?: 'welcome' | 'auth';
  lang: Language;
  onToggleLang: () => void;
  availableTenants?: TenantLoginHint[];
  isGlass?: boolean;
  accentPrimary?: string;
  accentSecondary?: string;
  onCompleteAuth: (profile: UserProfile) => void;
}

const SLIDES = [
  {
    icon: ShieldCheck,
    title: '1-Tap Gate Control',
    titleBn: '১-ট্যাপ গেট নিরাপত্তা',
    desc: 'Approve guests, deliveries, and domestic staff in seconds.',
    descBn: 'অতিথি, ডেলিভারি ও গৃহকর্মীদের তাৎক্ষণিক অনুমোদন।',
  },
  {
    icon: CreditCard,
    title: 'bKash & Nagad Billing',
    titleBn: 'বিকাশ ও নগদ বিলিং',
    desc: 'Pay rent, utilities, and service dues with verified receipts.',
    descBn: 'ভাড়া, ইউটিলিটি ও মাসিক চার্জ পরিশোধ ও ডিজিটাল রসিদ।',
  },
  {
    icon: BarChart3,
    title: 'Owner & Tenant Suite',
    titleBn: 'মালিক ও ভাড়াটিয়া স্যুট',
    desc: 'Multi-flat rent tracking, move-out notices, and verified reviews.',
    descBn: 'মালিকদের ফ্ল্যাট পরিচালনা, নোটিশ ও যাচাইকৃত রিভিউ।',
  },
];

export function WelcomeAuthScreen({
  initialStep = 'welcome',
  lang,
  onToggleLang,
  availableTenants = [],
  isGlass = false,
  accentPrimary = '#10B981',
  accentSecondary = '#EAB364',
  onCompleteAuth,
}: WelcomeAuthScreenProps) {
  const [step, setStep] = useState<'welcome' | 'auth'>(initialStep);
  const [slideIdx, setSlideIdx] = useState(0);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [accountType, setAccountType] = useState<AccountType>('owner');
  const [email, setEmail] = useState('octesy@email.com');
  const [password, setPassword] = useState('••••••••');
  const [fullName, setFullName] = useState('Tariq Hasan');

  const touchXRef = useRef<number | null>(null);

  useEffect(() => {
    if (step !== 'welcome') return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SLIDES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [step, slideIdx]);

  const submitUser = (
    provider: 'email' | 'google' | 'facebook',
    overrideType?: AccountType,
    overrideEmail?: string
  ) => {
    const cleanEmail = (overrideEmail ?? email).trim() || 'octesy@email.com';
    const matchedTenant = availableTenants.find(
      (item) => item.email.toLowerCase() === cleanEmail.toLowerCase()
    );
    const chosenType = overrideType ?? (matchedTenant ? 'tenant' : accountType);
    const fallbackTenant = availableTenants[0];
    const cleanName =
      authMode === 'signup' && fullName.trim()
        ? fullName.trim()
        : matchedTenant
        ? matchedTenant.name
        : chosenType === 'tenant'
        ? fallbackTenant?.name ?? 'Rafiul Islam'
        : chosenType === 'admin'
        ? 'Kamrul Hasan'
        : chosenType === 'guard'
        ? 'Karim Mia'
        : 'Tariq Hasan';

    const resolvedEmail =
      matchedTenant?.email ??
      (chosenType === 'tenant' && cleanEmail === 'octesy@email.com' && fallbackTenant
        ? fallbackTenant.email
        : cleanEmail);

    onCompleteAuth({
      name: cleanName,
      nameBn: chosenType === 'guard' ? 'করিম মিয়া' : cleanName,
      username: `@${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.')}`,
      bio:
        chosenType === 'tenant'
          ? `Tenant · Flat ${matchedTenant?.flatNumber ?? fallbackTenant?.flatNumber ?? '4B'}, Greenview Heights`
          : chosenType === 'admin'
          ? 'Committee Secretary · Greenview Heights'
          : chosenType === 'guard'
          ? 'Chief Security Officer · Main Gate'
          : 'Flat Owner · Greenview Heights, Dhanmondi',
      email: resolvedEmail,
      phone: '+880 1711-889922',
      accountType: chosenType,
      avatar: TARIQ_AVATAR,
      nidVerified: true,
      dmpVerified: true,
      authProvider: provider,
    });
  };

  const activeSlide = SLIDES[slideIdx];
  const SlideIcon = activeSlide.icon;

  return (
    <div
      className={`relative h-[100dvh] text-[#F8FAFC] flex flex-col overflow-hidden ${
        isGlass ? 'bg-[#050914]' : 'bg-[#080B0F]'
      }`}
    >
      {isGlass && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div
            className="animate-glass-slow absolute -top-28 -left-24 h-[420px] w-[420px] rounded-full opacity-45 blur-[95px]"
            style={{ backgroundColor: accentPrimary }}
          />
          <div
            className="animate-glass-alt absolute top-[35%] -right-24 h-[360px] w-[360px] rounded-full opacity-30 blur-[100px]"
            style={{ backgroundColor: accentSecondary }}
          />
          <div className="animate-glass-slow absolute -bottom-24 left-[20%] h-[340px] w-[340px] rounded-full bg-[#3B82F6]/30 blur-[100px]" />
        </div>
      )}

      {/* Minimal Clean Top Bar */}
      <header className="relative z-10 mx-auto w-full max-w-md px-5 pt-5 pb-2 flex items-center justify-between shrink-0">
        {step === 'auth' ? (
          <button
            type="button"
            onClick={() => setStep('welcome')}
            aria-label="Return to welcome"
            className={`min-h-[42px] min-w-[42px] rounded-full border flex items-center justify-center text-[#F8FAFC] hover:border-[#10B981]/50 transition-colors ${
              isGlass
                ? 'bg-white/10 backdrop-blur-xl border-white/20'
                : 'bg-[#12171F] border-white/10'
            }`}
          >
            <ArrowLeft size={18} />
          </button>
        ) : (
          <span className="text-xs font-semibold text-[#94A3B8]">v1.0.0</span>
        )}

        <button
          type="button"
          onClick={onToggleLang}
          className={`min-h-[36px] rounded-full border px-3.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#10B981]/50 transition-colors whitespace-nowrap ${
            isGlass
              ? 'bg-white/10 backdrop-blur-xl border-white/20'
              : 'bg-[#12171F] border-white/10'
          }`}
        >
          {lang === 'en' ? 'বাংলা' : 'English'}
        </button>
      </header>

      <main className="relative z-10 android-scroll flex-1 px-5 pb-6 flex items-center justify-center">
        <AnimatePresence mode="wait">
          {step === 'welcome' ? (
            <motion.div
              key="welcome-stage"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md flex flex-col items-center text-center space-y-7 my-auto"
            >
              {/* Clean Stacked Brand Lockup */}
              <div className="flex flex-col items-center space-y-3">
                <div className="p-3 rounded-[28px] bg-[#11161E] border border-white/10 shadow-[0_20px_50px_-12px_rgba(16,185,129,0.3)]">
                  <ThikanaLogo size={68} animate accentColor="#10B981" />
                </div>
                <div>
                  <h1 className="text-3xl font-extrabold font-display tracking-tight text-white">
                    {lang === 'bn' ? 'ঠিকানা' : 'Thikana'}
                  </h1>
                  <p className="text-xs font-medium text-[#EAB364] mt-0.5">
                    Powered by Octesy
                  </p>
                </div>
              </div>

              {/* Concise Headline */}
              <h2 className="text-2xl sm:text-3xl font-bold font-display leading-snug text-balance">
                {lang === 'bn'
                  ? 'স্মার্ট আবাসন, আরও সহজ।'
                  : 'Smart Living, Simplified.'}
              </h2>

              {/* Interactive Auto-Advancing 1-Card Feature Carousel */}
              <div
                onTouchStart={(e) => {
                  touchXRef.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (touchXRef.current === null) return;
                  const dx = e.changedTouches[0].clientX - touchXRef.current;
                  touchXRef.current = null;
                  if (dx < -40) setSlideIdx((i) => (i + 1) % SLIDES.length);
                  if (dx > 40) setSlideIdx((i) => (i - 1 + SLIDES.length) % SLIDES.length);
                }}
                className={`w-full rounded-3xl border p-6 space-y-4 overflow-hidden ${
                  isGlass
                    ? 'bg-white/[0.08] backdrop-blur-2xl border-white/20 shadow-[0_20px_45px_-16px_rgba(0,0,0,0.65)]'
                    : 'bg-[#11161E] border-white/8'
                }`}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={slideIdx}
                    initial={{ opacity: 0, x: 22, scale: 0.97 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -22, scale: 0.97 }}
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col items-center space-y-3"
                  >
                    <motion.div
                      initial={{ scale: 0.78, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.3, delay: 0.05 }}
                      className="h-12 w-12 rounded-2xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center"
                    >
                      <SlideIcon size={24} />
                    </motion.div>
                    <motion.h3
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, delay: 0.1 }}
                      className="text-base font-bold text-white"
                    >
                      {lang === 'bn' ? activeSlide.titleBn : activeSlide.title}
                    </motion.h3>
                    <motion.p
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, delay: 0.16 }}
                      className="text-xs text-[#94A3B8] leading-relaxed max-w-[280px]"
                    >
                      {lang === 'bn' ? activeSlide.descBn : activeSlide.desc}
                    </motion.p>
                  </motion.div>
                </AnimatePresence>

                <div className="flex items-center justify-center gap-2 pt-1">
                  {SLIDES.map((s, idx) => (
                    <button
                      key={s.title}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`relative h-1.5 rounded-full overflow-hidden transition-all ${
                        idx === slideIdx ? 'w-8 bg-white/15' : 'w-2 bg-white/20'
                      }`}
                    >
                      {idx === slideIdx && (
                        <motion.span
                          key={`progress-${slideIdx}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 3.1, ease: 'linear' }}
                          style={{ transformOrigin: 'left center' }}
                          className="absolute inset-0 bg-[#10B981] rounded-full"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Clean Single-Line Action Stack */}
              <div className="w-full space-y-2.5">
                <button
                  type="button"
                  onClick={() => setStep('auth')}
                  className="w-full min-h-[52px] rounded-2xl bg-[#10B981] text-[#04120D] text-sm font-extrabold flex items-center justify-center gap-2 shadow-[0_12px_30px_-8px_rgba(16,185,129,0.5)] active:scale-[0.98] transition-transform whitespace-nowrap"
                >
                  <span>{lang === 'bn' ? 'শুরু করুন' : 'Get Started'}</span>
                  <ArrowRight size={17} />
                </button>

                <button
                  type="button"
                  onClick={() => setStep('auth')}
                  className="w-full min-h-[50px] rounded-2xl bg-[#12171F] border border-white/10 text-sm font-semibold text-white hover:border-white/25 transition-colors whitespace-nowrap"
                >
                  {lang === 'bn' ? 'সাইন ইন করুন' : 'Sign In'}
                </button>

                <button
                  type="button"
                  onClick={() => submitUser('email', 'owner')}
                  className="pt-1 text-xs font-semibold text-[#94A3B8] hover:text-[#10B981] transition-colors whitespace-nowrap"
                >
                  Demo Login · octesy@email.com
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="auth-stage"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl space-y-5 my-auto ${
                isGlass
                  ? 'bg-[#0D1526]/75 backdrop-blur-2xl border-white/20'
                  : 'bg-[#11161E] border-white/10'
              }`}
            >
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-extrabold font-display">
                  {authMode === 'login' ? 'Sign In' : 'Create Account'}
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Thikana · Powered by Octesy
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#080B0F] p-1">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`min-h-[40px] rounded-xl text-xs font-bold transition-all ${
                    authMode === 'login'
                      ? 'bg-[#10B981] text-[#04120D]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className={`min-h-[40px] rounded-xl text-xs font-bold transition-all ${
                    authMode === 'signup'
                      ? 'bg-[#10B981] text-[#04120D]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'owner', label: 'Owner' },
                    { id: 'tenant', label: 'Tenant' },
                    { id: 'admin', label: 'Admin' },
                    { id: 'guard', label: 'Guard' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAccountType(item.id)}
                    className={`min-h-[38px] rounded-xl text-xs font-bold border transition-all ${
                      accountType === item.id
                        ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
                        : 'bg-[#080B0F]/60 border-white/10 text-[#94A3B8]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => submitUser('google')}
                  className="min-h-[44px] rounded-xl bg-white text-[#0B1221] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#E2E8F0] transition-colors"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => submitUser('facebook')}
                  className="min-h-[44px] rounded-xl bg-[#1877F2] text-white text-xs font-bold flex items-center justify-center gap-2 hover:brightness-110 transition-all"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
                  </svg>
                  <span>Facebook</span>
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitUser('email');
                }}
                className="space-y-3"
              >
                {authMode === 'signup' && (
                  <div className="relative">
                    <UserCheck
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
                    />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full min-h-[44px] rounded-xl bg-[#080B0F] border border-white/10 pl-10 pr-4 text-sm text-white outline-none focus:border-[#10B981]"
                    />
                  </div>
                )}

                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="octesy@email.com"
                    className="w-full min-h-[44px] rounded-xl bg-[#080B0F] border border-white/10 pl-10 pr-4 text-sm text-white outline-none focus:border-[#10B981]"
                  />
                </div>

                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
                  />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full min-h-[44px] rounded-xl bg-[#080B0F] border border-white/10 pl-10 pr-4 text-sm text-white outline-none focus:border-[#10B981]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-[#10B981] text-[#04120D] text-sm font-extrabold flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all"
                >
                  <CheckCircle2 size={17} />
                  <span>
                    {authMode === 'login' ? 'Continue' : 'Create Account'}
                  </span>
                </button>
              </form>

              {availableTenants.length > 0 && (
                <div className="rounded-xl bg-[#080B0F]/80 border border-white/8 p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[#94A3B8]">
                    <span className="flex items-center gap-1.5">
                      <Building2 size={14} className="text-[#10B981]" />
                      <span>Quick Tenant Sign-In</span>
                    </span>
                    <span className="font-mono-tabular">octesy@email.com</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {availableTenants.slice(0, 4).map((ten) => (
                      <button
                        key={ten.email}
                        type="button"
                        onClick={() => submitUser('email', 'tenant', ten.email)}
                        className="rounded-lg bg-[#11161E] border border-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#F8FAFC] hover:border-[#10B981] transition-colors whitespace-nowrap"
                      >
                        Flat {ten.flatNumber} · {ten.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

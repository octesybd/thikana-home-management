import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BellRing,
  Building2,
  CheckCircle2,
  FileText,
  Megaphone,
  Plus,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import {
  AccentPreset,
  DensityMode,
  FlatPaymentRow,
  GuardLog,
  Language,
  SocietyExpense,
  SocietyNotice,
  SocietyPoll,
} from '../types/thikana';
import { formatBDT, getContrastText, t } from '../data/localization';

interface AdminScreensProps {
  activeTab: string;
  lang: Language;
  accent: AccentPreset;
  density: DensityMode;
  flatPayments: FlatPaymentRow[];
  onRemindFlat: (flatNumber: string) => void;
  expenses: SocietyExpense[];
  onAddExpense: (exp: Omit<SocietyExpense, 'id'>) => void;
  guardLogs: GuardLog[];
  onPublishNotice: (notice: Omit<SocietyNotice, 'id' | 'date'>) => void;
  onPublishPoll: (question: string, options: string[]) => void;
  onToast: (msg: string) => void;
}

export function AdminScreens({
  activeTab,
  lang,
  accent,
  density,
  flatPayments,
  onRemindFlat,
  expenses,
  onAddExpense,
  guardLogs,
  onPublishNotice,
  onPublishPoll,
  onToast,
}: AdminScreensProps) {
  const pad = density === 'compact' ? 'p-3.5' : 'p-5';
  const btnTextColor = getContrastText(accent.primary);

  // Memo preview & Add Expense
  const [selectedMemo, setSelectedMemo] = useState<SocietyExpense | null>(null);
  const [showAddExp, setShowAddExp] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<SocietyExpense['category']>('Maintenance');
  const [expAmount, setExpAmount] = useState('');
  const [expVendor, setExpVendor] = useState('');

  // Bill Generator state
  const [billingMode, setBillingMode] = useState<'fixed' | 'sqft'>('fixed');
  const [baseRate, setBaseRate] = useState(4500);
  const [sqftRate, setSqftRate] = useState(3);
  const [genShare, setGenShare] = useState(1250);
  const [wasaShare, setWasaShare] = useState(850);
  const [parkingFee, setParkingFee] = useState(1000);
  const [billsGeneratedAt, setBillsGeneratedAt] = useState<string | null>(null);

  // Notice & Poll Publisher state
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeCat, setNoticeCat] = useState<SocietyNotice['category']>('Notice');
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOpt1, setPollOpt1] = useState('Approve proposal');
  const [pollOpt2, setPollOpt2] = useState('Discuss in next AGM');

  const paidTotal = flatPayments
    .filter((f) => f.status === 'paid')
    .reduce((s, f) => s + f.amount, 0);
  const dueTotal = flatPayments
    .filter((f) => f.status === 'due')
    .reduce((s, f) => s + f.amount, 0);
  const grandTotal = paidTotal + dueTotal;
  const paidPct = grandTotal > 0 ? Math.round((paidTotal / grandTotal) * 100) : 0;

  // Donut SVG math
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (paidPct / 100) * circumference;

  const monthlyBarData = [
    { m: 'Jul', collected: 92 },
    { m: 'Aug', collected: 96 },
    { m: 'Sep', collected: 88 },
    { m: 'Oct', collected: 94 },
    { m: 'Nov', collected: 98 },
    { m: 'Dec', collected: paidPct },
  ];

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!expTitle.trim() || !amt) return;
    onAddExpense({
      title: expTitle.trim(),
      titleBn: expTitle.trim(),
      category: expCategory,
      amount: amt,
      date: '12 Dec 2026',
      vendor: expVendor.trim() || 'Local Society Vendor',
      hasMemo: true,
      memoRef: `MEMO-${Math.floor(1000 + Math.random() * 8999)}`,
    });
    setExpTitle('');
    setExpAmount('');
    setExpVendor('');
    setShowAddExp(false);
    onToast('Expense logged & cash memo published to all flat owners');
  };

  const handleGenerateAllBills = () => {
    const samplePerFlat =
      (billingMode === 'fixed' ? baseRate : sqftRate * 1650) + genShare + wasaShare + parkingFee;
    setBillsGeneratedAt(`Generated 24 flat bills (${formatBDT(samplePerFlat, lang)} avg)`);
    onToast('December billing cycle generated for all 24 flats');
  };

  const handlePublishNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    onPublishNotice({
      title: noticeTitle.trim(),
      titleBn: noticeTitle.trim(),
      body: noticeBody.trim(),
      bodyBn: noticeBody.trim(),
      category: noticeCat,
      categoryBn: noticeCat,
      author: 'Executive Committee Admin',
      pinned: true,
    });
    setNoticeTitle('');
    setNoticeBody('');
    onToast('Notice pushed live to all residents');
  };

  const handlePublishPoll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pollQuestion.trim()) return;
    onPublishPoll(pollQuestion.trim(), [pollOpt1.trim(), pollOpt2.trim()].filter(Boolean));
    setPollQuestion('');
    onToast('Live poll published to Community tab');
  };

  return (
    <div className="space-y-5">
      {activeTab === 'overview' && (
        <motion.div
          key="adm-overview"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          {/* Financial Donut & Monthly Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div
              className={`lg:col-span-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col sm:flex-row items-center gap-6`}
            >
              <div className="relative h-36 w-36 shrink-0 flex items-center justify-center">
                <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128">
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="var(--bg-elevated)"
                    strokeWidth="14"
                  />
                  <motion.circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke={accent.primary}
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  />
                </svg>
                <div className="absolute text-center">
                  <div className="text-2xl font-extrabold tabular-nums">{paidPct}%</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">Collected</div>
                </div>
              </div>

              <div className="flex-1 space-y-3 w-full">
                <div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    December 2026 Collection
                  </p>
                  <h3 className="text-xl font-bold mt-0.5">Service Charge Health</h3>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="text-xs text-[var(--text-secondary)]">Collected</div>
                    <div className="text-lg font-extrabold text-[#16A34A] tabular-nums">
                      {formatBDT(paidTotal, lang)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--text-secondary)]">Outstanding Due</div>
                    <div className="text-lg font-extrabold text-[#D97706] tabular-nums">
                      {formatBDT(dueTotal, lang)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              className={`lg:col-span-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold">6-Month Collection Ratio</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Greenview Heights · 24 Residential Units
                  </p>
                </div>
                <span className="text-xs font-bold text-[#E5A93C]">94% Avg</span>
              </div>

              <div className="mt-4 flex items-end justify-between gap-3 h-32 pt-4">
                {monthlyBarData.map((bar, i) => (
                  <div key={bar.m} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
                      {bar.collected}%
                    </span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${bar.collected}%` }}
                      transition={{ duration: 0.55, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full max-w-[34px] rounded-t-xl"
                      style={{
                        backgroundColor: i === monthlyBarData.length - 1 ? '#E5A93C' : accent.primary,
                      }}
                    />
                    <span className="text-xs font-semibold">{bar.m}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Flat Collection List + 1-Tap Defaulter Reminder */}
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Flat-wise Status & 1-Tap Defaulter Reminder</h3>
              <span className="text-xs text-[var(--text-secondary)]">
                {flatPayments.filter((f) => f.status === 'due').length} unpaid flats
              </span>
            </div>
            <div className="divide-y divide-[var(--border-hairline)]">
              {flatPayments.map((row) => (
                <div
                  key={row.flatNumber}
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">
                      Flat {row.flatNumber} · {row.residentName}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                      {formatBDT(row.amount, lang)}{' '}
                      {row.status === 'paid'
                        ? `· Paid via ${row.method}`
                        : row.remindedAt
                        ? `· Reminded ${row.remindedAt}`
                        : '· Payment Pending'}
                    </div>
                  </div>
                  {row.status === 'paid' ? (
                    <span className="text-xs font-bold text-[#16A34A] flex items-center gap-1 shrink-0 whitespace-nowrap">
                      <CheckCircle2 size={14} /> Paid
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onRemindFlat(row.flatNumber);
                        onToast(`Polite Bangla/EN reminder sent to Flat ${row.flatNumber}`);
                      }}
                      className="min-h-[40px] rounded-xl px-3.5 text-xs font-semibold flex items-center gap-1.5 text-white shrink-0 transition-transform active:scale-95 whitespace-nowrap"
                      style={{ backgroundColor: row.remindedAt ? '#64748B' : accent.primary }}
                    >
                      <BellRing size={14} />
                      <span>{row.remindedAt ? t(lang, 'reminderSent') : t(lang, 'sendReminder')}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* TRANSPARENT EXPENSE LEDGER */}
      {activeTab === 'ledger' && (
        <motion.div
          key="adm-ledger"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold">Transparent Society Expense Ledger</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Visible to all flat owners with verified cash memo previews
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddExp(true)}
              className="min-h-[42px] rounded-xl px-4 text-xs font-bold flex items-center gap-1.5"
              style={{ backgroundColor: accent.primary, color: btnTextColor }}
            >
              <Plus size={15} />
              <span>{t(lang, 'addExpense')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} flex flex-col justify-between gap-3`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {exp.category} · {exp.date}
                    </p>
                    <h4 className="text-sm font-bold mt-0.5">
                      {lang === 'bn' ? exp.titleBn : exp.title}
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{exp.vendor}</p>
                  </div>
                  <div className="text-lg font-extrabold tabular-nums shrink-0">
                    {formatBDT(exp.amount, lang)}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)] text-xs">
                  <span className="font-mono-tabular text-[var(--text-secondary)]">
                    Ref: {exp.memoRef}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedMemo(exp)}
                    className="min-h-[36px] rounded-lg px-3 font-semibold bg-[var(--bg-elevated)] flex items-center gap-1.5"
                  >
                    <Receipt size={14} />
                    <span>View Cash Memo</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* MONTHLY BILL GENERATOR */}
      {activeTab === 'bills' && (
        <motion.div
          key="adm-bills"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <div
            className={`lg:col-span-7 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-4`}
          >
            <h3 className="text-base font-bold">Monthly Bill Rate Configuration</h3>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-elevated)] p-1">
              <button
                type="button"
                onClick={() => setBillingMode('fixed')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold ${
                  billingMode === 'fixed'
                    ? 'bg-[var(--bg-surface)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Fixed Flat Rate
              </button>
              <button
                type="button"
                onClick={() => setBillingMode('sqft')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold ${
                  billingMode === 'sqft'
                    ? 'bg-[var(--bg-surface)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Per Sq-Ft Rate
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {billingMode === 'fixed' ? (
                <label className="space-y-1.5">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Service Charge (BDT)
                  </span>
                  <input
                    type="number"
                    value={baseRate}
                    onChange={(e) => setBaseRate(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm font-semibold tabular-nums outline-none"
                  />
                </label>
              ) : (
                <label className="space-y-1.5">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Rate per Sq-Ft (BDT)
                  </span>
                  <input
                    type="number"
                    value={sqftRate}
                    onChange={(e) => setSqftRate(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm font-semibold tabular-nums outline-none"
                  />
                </label>
              )}

              <label className="space-y-1.5">
                <span className="font-semibold text-[var(--text-secondary)]">
                  Generator Diesel Share (BDT)
                </span>
                <input
                  type="number"
                  value={genShare}
                  onChange={(e) => setGenShare(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm font-semibold tabular-nums outline-none"
                />
              </label>

              <label className="space-y-1.5">
                <span className="font-semibold text-[var(--text-secondary)]">
                  WASA Shared Water (BDT)
                </span>
                <input
                  type="number"
                  value={wasaShare}
                  onChange={(e) => setWasaShare(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm font-semibold tabular-nums outline-none"
                />
              </label>

              <label className="space-y-1.5">
                <span className="font-semibold text-[var(--text-secondary)]">
                  Basement Parking (BDT)
                </span>
                <input
                  type="number"
                  value={parkingFee}
                  onChange={(e) => setParkingFee(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm font-semibold tabular-nums outline-none"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={handleGenerateAllBills}
              className="w-full min-h-[48px] rounded-xl text-sm font-bold flex items-center justify-center gap-2"
              style={{ backgroundColor: accent.primary, color: btnTextColor }}
            >
              <Building2 size={17} />
              <span>{t(lang, 'generateBills')}</span>
            </button>

            {billsGeneratedAt && (
              <div className="rounded-xl bg-[#16A34A]/10 text-[#16A34A] px-4 py-3 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 size={16} />
                <span>{billsGeneratedAt}</span>
              </div>
            )}
          </div>

          <div
            className={`lg:col-span-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}
          >
            <h4 className="text-sm font-bold">Preview · Flat 5A (1,850 sq ft)</h4>
            <div className="divide-y divide-[var(--border-hairline)] text-sm">
              <div className="flex justify-between py-2.5">
                <span className="text-[var(--text-secondary)]">Service Charge</span>
                <span className="font-semibold tabular-nums">
                  {formatBDT(billingMode === 'fixed' ? baseRate : sqftRate * 1850, lang)}
                </span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-[var(--text-secondary)]">Generator Share</span>
                <span className="font-semibold tabular-nums">{formatBDT(genShare, lang)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-[var(--text-secondary)]">WASA Water</span>
                <span className="font-semibold tabular-nums">{formatBDT(wasaShare, lang)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-[var(--text-secondary)]">Parking Fee</span>
                <span className="font-semibold tabular-nums">{formatBDT(parkingFee, lang)}</span>
              </div>
              <div className="flex justify-between pt-3 font-extrabold text-lg">
                <span>Estimated Total</span>
                <span className="tabular-nums">
                  {formatBDT(
                    (billingMode === 'fixed' ? baseRate : sqftRate * 1850) +
                      genShare +
                      wasaShare +
                      parkingFee,
                    lang
                  )}
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* STAFF PATROL MONITOR + NOTICE & POLL PUBLISHER */}
      {activeTab === 'staff' && (
        <motion.div
          key="adm-staff"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          {/* Guard Attendance & Night Patrol */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="text-sm font-bold px-1">Guard Attendance & Night Patrol QR Compliance</h3>
            {guardLogs.map((log) => (
              <div
                key={log.id}
                className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-bold">
                      {lang === 'bn' ? log.guardNameBn : log.guardName}
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {log.shift} · In: {log.checkIn} · Out: {log.checkOut}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#16A34A]">Verified</span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  {log.patrolCheckpoints.map((cp) => (
                    <div
                      key={cp.location}
                      className="rounded-xl bg-[var(--bg-elevated)] p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center gap-1 font-semibold text-[#16A34A]">
                        <ShieldCheck size={13} />
                        <span className="truncate">{lang === 'bn' ? cp.locationBn : cp.location}</span>
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[var(--text-secondary)]">
                        {cp.time}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Notice & Poll Publisher */}
          <div className="lg:col-span-6 space-y-4">
            <form
              onSubmit={handlePublishNotice}
              className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}
            >
              <div className="flex items-center gap-2">
                <Megaphone size={17} style={{ color: accent.primary }} />
                <h3 className="text-sm font-bold">{t(lang, 'publishNotice')}</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(['Notice', 'Maintenance', 'AGM', 'Security'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNoticeCat(cat)}
                    className={`min-h-[36px] rounded-xl text-xs font-semibold whitespace-nowrap ${
                      noticeCat === cat
                        ? ''
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                    style={
                      noticeCat === cat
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
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="Notice headline (EN or বাংলা)..."
                className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none"
              />
              <textarea
                required
                rows={2}
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                placeholder="Announcement details for all flats..."
                className="w-full rounded-xl bg-[var(--bg-elevated)] p-3.5 text-sm outline-none"
              />
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl text-xs font-bold"
                style={{ backgroundColor: accent.primary, color: btnTextColor }}
              >
                Broadcast Notice to Residents
              </button>
            </form>

            <form
              onSubmit={handlePublishPoll}
              className={`rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] ${pad} space-y-3`}
            >
              <h3 className="text-sm font-bold">Create Quick Society Poll</h3>
              <input
                required
                type="text"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="Poll question..."
                className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={pollOpt1}
                  onChange={(e) => setPollOpt1(e.target.value)}
                  className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-3 text-xs outline-none"
                />
                <input
                  type="text"
                  value={pollOpt2}
                  onChange={(e) => setPollOpt2(e.target.value)}
                  className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-3 text-xs outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[42px] rounded-xl text-xs font-bold bg-[var(--bg-elevated)] hover:opacity-85"
              >
                Launch Live Poll
              </button>
            </form>
          </div>
        </motion.div>
      )}

      {/* Cash Memo Modal */}
      <AnimatePresence>
        {selectedMemo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMemo(null)}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="relative z-10 w-full max-w-sm rounded-3xl bg-white text-[#10201C] p-6 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-[#0D6E5E]">
                  <FileText size={16} />
                  <span>Verified Cash Memo</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMemo(null)}
                  aria-label="Return"
                  className="p-1.5 rounded-lg bg-slate-100"
                >
                  <ArrowLeft size={15} />
                </button>
              </div>
              <div className="border-y border-dashed border-black/20 py-3 space-y-1 text-xs">
                <div className="font-bold text-sm">{selectedMemo.title}</div>
                <div className="text-slate-600">Vendor: {selectedMemo.vendor}</div>
                <div className="text-slate-600">Date: {selectedMemo.date}</div>
                <div className="font-mono-tabular text-slate-600">
                  Memo ID: {selectedMemo.memoRef}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Voucher Amount</span>
                <span className="text-xl font-extrabold tabular-nums text-[#0D6E5E]">
                  ৳{selectedMemo.amount.toLocaleString('en-IN')}
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Expense Modal */}
      <AnimatePresence>
        {showAddExp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddExp(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleAddExpenseSubmit}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-[var(--bg-surface)] p-6 border border-[var(--border-hairline)] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">{t(lang, 'addExpense')}</h3>
                <button
                  type="button"
                  onClick={() => setShowAddExp(false)}
                  aria-label="Return"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[var(--bg-elevated)]"
                >
                  <ArrowLeft size={17} />
                </button>
              </div>
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as SocietyExpense['category'])}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none"
              >
                <option value="Maintenance">Maintenance</option>
                <option value="Diesel">Generator Diesel</option>
                <option value="DESCO">DESCO Electricity</option>
                <option value="WASA">WASA Water</option>
                <option value="Salary">Staff Salary</option>
              </select>
              <input
                required
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="Expense title"
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none"
              />
              <input
                required
                type="number"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="Amount in BDT"
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none"
              />
              <input
                type="text"
                value={expVendor}
                onChange={(e) => setExpVendor(e.target.value)}
                placeholder="Vendor / Payee name"
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none"
              />
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: accent.primary }}
              >
                Publish Expense & Cash Memo
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

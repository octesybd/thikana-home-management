import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Camera,
  CheckCircle2,
  Package,
  QrCode,
  Send,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserCheck,
  Utensils,
} from 'lucide-react';
import { AccentPreset, GateVisitor, GuestPass, Language } from '../types/thikana';
import { GUARD_AVATAR, VISITOR_AVATAR } from '../data/mockData';
import { getContrastText } from '../data/localization';

interface GuardScreensProps {
  activeTab: string;
  lang: Language;
  accent: AccentPreset;
  guestPasses: GuestPass[];
  onAddVisitorFromGuard: (visitor: Omit<GateVisitor, 'id' | 'timestamp' | 'status'>) => void;
  onToast: (msg: string) => void;
}

const FLAT_GRID = ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B', '5A', '5B', '6A', '6B'];

const PATROL_POINTS = [
  { id: 'main', bn: 'মূল গেট', en: 'Main Gate' },
  { id: 'garage', bn: 'বেসমেন্ট গ্যারেজ', en: 'Basement Garage' },
  { id: 'gen', bn: 'জেনারেটর রুম', en: 'Generator Room' },
  { id: 'roof', bn: 'ছাদের ট্যাংক', en: 'Rooftop Tank' },
];

export function GuardScreens({
  activeTab,
  accent,
  guestPasses,
  onAddVisitorFromGuard,
  onToast,
}: GuardScreensProps) {
  const btnTextColor = getContrastText(accent.primary);
  const [selectedFlat, setSelectedFlat] = useState('5A');
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorPurpose, setVisitorPurpose] = useState('Guest / অতিথি');
  const [photoCaptured, setPhotoCaptured] = useState(false);

  const [deliveryFlat, setDeliveryFlat] = useState('5A');
  const [qrInput, setQrInput] = useState('');
  const [scanResult, setScanResult] = useState<{
    valid: boolean;
    message: string;
    detail: string;
  } | null>(null);

  const [shiftCheckedIn, setShiftCheckedIn] = useState(true);
  const [checkedPoints, setCheckedPoints] = useState<Record<string, string>>({
    main: '09:05 PM',
    garage: '11:30 PM',
  });

  const handleVisitorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim()) return;
    onAddVisitorFromGuard({
      name: visitorName.trim(),
      nameBn: visitorName.trim(),
      phone: visitorPhone.trim() || '+880 1711-000000',
      flatNumber: selectedFlat,
      purpose: visitorPurpose,
      purposeBn: visitorPurpose,
      type: 'guest',
      provider: 'Guest',
      photo: VISITOR_AVATAR,
    });
    setVisitorName('');
    setVisitorPhone('');
    setPhotoCaptured(false);
    onToast(`ফ্ল্যাট ${selectedFlat}-এ নোটিফিকেশন পাঠানো হয়েছে!`);
  };

  const handleQuickDelivery = (
    provider: 'Foodpanda' | 'Pathao' | 'Chaldal' | 'Parcel',
    bnLabel: string
  ) => {
    onAddVisitorFromGuard({
      name: `${provider} Delivery`,
      nameBn: `${bnLabel} ডেলিভারি`,
      phone: '+880 1800-000123',
      flatNumber: deliveryFlat,
      purpose: `${provider} Parcel at Main Gate`,
      purposeBn: `মূল গেটে ${bnLabel} পার্সেল এসেছে`,
      type: 'delivery',
      provider,
      photo: VISITOR_AVATAR,
    });
    onToast(`ফ্ল্যাট ${deliveryFlat}-এ ${bnLabel} এন্ট্রি পাঠানো হয়েছে`);
  };

  const handleVerifyQr = (codeToCheck: string) => {
    const clean = codeToCheck.trim().toUpperCase();
    const match = guestPasses.find((p) => p.passCode.toUpperCase() === clean);
    if (match) {
      setScanResult({
        valid: true,
        message: `অনুমোদিত পাস · ফ্ল্যাট ${match.flatNumber}`,
        detail: `${match.guestName} (${match.timeWindow})`,
      });
      onToast(`QR Pass Verified for Flat ${match.flatNumber}`);
    } else {
      setScanResult({
        valid: false,
        message: 'অবৈধ বা মেয়াদোত্তীর্ণ কোড',
        detail: `কোড "${clean || 'EMPTY'}" পাওয়া যায়নি`,
      });
    }
  };

  const handlePatrolScan = (id: string, bnLabel: string) => {
    const now = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setCheckedPoints((prev) => ({ ...prev, [id]: now }));
    onToast(`${bnLabel} টহল চেক-ইন সম্পন্ন (${now})`);
  };

  return (
    <div className="space-y-5 font-bangla">
      {/* Guard Identity Banner */}
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={GUARD_AVATAR}
            alt="Head Guard Karim Mia"
            referrerPolicy="no-referrer"
            className="h-14 w-14 rounded-2xl object-cover border border-[var(--border-hairline)]"
          />
          <div>
            <h2 className="text-base font-bold">করিম মিয়া · প্রধান সিকিউরিটি গার্ড</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              গ্রিনভিউ হাইটস মেইন গেট · High-Contrast Bangla Mode
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-[#16A34A] shrink-0">ডিউটি চালু</span>
      </div>

      {/* TAB 1: QUICK VISITOR ENTRY */}
      {activeTab === 'entry' && (
        <motion.form
          key="guard-entry"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleVisitorSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <div className="lg:col-span-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
            <h3 className="text-base font-bold">১. ফ্ল্যাট নম্বর বেছে নিন (Select Flat)</h3>
            <div className="grid grid-cols-4 gap-2.5">
              {FLAT_GRID.map((f) => {
                const active = selectedFlat === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSelectedFlat(f)}
                    className={`min-h-[56px] rounded-2xl text-base font-extrabold transition-all active:scale-95 ${
                      active
                        ? 'shadow-md'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                    style={
                      active ? { backgroundColor: accent.primary, color: btnTextColor } : undefined
                    }
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-4">
            <h3 className="text-base font-bold">২. অতিথির তথ্য ও ছবি (Visitor Info)</h3>

            <button
              type="button"
              onClick={() => {
                setPhotoCaptured(true);
                onToast('অতিথির ছবি তোলা হয়েছে');
              }}
              className={`w-full min-h-[64px] rounded-2xl border-2 border-dashed flex items-center justify-center gap-3 text-sm font-bold transition-colors ${
                photoCaptured
                  ? 'border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
              }`}
            >
              {photoCaptured ? <CheckCircle2 size={22} /> : <Camera size={22} />}
              <span>
                {photoCaptured
                  ? 'ছবি সংযুক্ত হয়েছে (Retake Photo)'
                  : 'অতিথির ছবি তুলুন (Capture Photo)'}
              </span>
            </button>

            <input
              required
              type="text"
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              placeholder="অতিথির নাম (Guest Name)"
              className="w-full min-h-[52px] rounded-2xl bg-[var(--bg-elevated)] px-4 text-base outline-none"
            />
            <input
              type="tel"
              value={visitorPhone}
              onChange={(e) => setVisitorPhone(e.target.value)}
              placeholder="মোবাইল নম্বর (017...)"
              className="w-full min-h-[52px] rounded-2xl bg-[var(--bg-elevated)] px-4 text-base outline-none"
            />

            <div className="grid grid-cols-3 gap-2">
              {['Guest / অতিথি', 'Technician / মিস্ত্রি', 'Relative / আত্মীয়'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setVisitorPurpose(p)}
                  className={`min-h-[46px] rounded-xl px-2 text-xs font-bold ${
                    visitorPurpose === p
                      ? 'text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                  style={visitorPurpose === p ? { backgroundColor: accent.primary } : undefined}
                >
                  {p}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="w-full min-h-[60px] rounded-2xl text-base font-extrabold flex items-center justify-center gap-2.5 shadow-lg active:scale-[0.98] transition-transform"
              style={{ backgroundColor: accent.primary, color: btnTextColor }}
            >
              <Send size={20} />
              <span>ফ্ল্যাট {selectedFlat}-এ অনুমতি পাঠান</span>
            </button>
          </div>
        </motion.form>
      )}

      {/* TAB 2: DELIVERY DROP-OFF */}
      {activeTab === 'delivery' && (
        <motion.div
          key="guard-delivery"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
            <h3 className="text-base font-bold">১. ফ্ল্যাট নির্বাচন করুন (Select Flat)</h3>
            <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
              {FLAT_GRID.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setDeliveryFlat(f)}
                  className={`min-h-[50px] rounded-xl text-sm font-extrabold ${
                    deliveryFlat === f
                      ? 'text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  }`}
                  style={deliveryFlat === f ? { backgroundColor: accent.primary } : undefined}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { id: 'Foodpanda' as const, bn: 'ফুডপান্ডা', color: '#D70F64', icon: Utensils },
              { id: 'Pathao' as const, bn: 'পাঠাও ফুড/পার্সেল', color: '#E11D48', icon: Truck },
              { id: 'Chaldal' as const, bn: 'চালডাল বাজার', color: '#D97706', icon: ShoppingBag },
              { id: 'Parcel' as const, bn: 'কুরিয়ার / পার্সেল', color: '#0D6E5E', icon: Package },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleQuickDelivery(item.id, item.bn)}
                  className="min-h-[124px] rounded-3xl p-5 text-left text-white flex flex-col justify-between shadow-md active:scale-[0.97] transition-transform"
                  style={{ backgroundColor: item.color }}
                >
                  <Icon size={28} />
                  <div>
                    <div className="text-lg font-extrabold">{item.bn}</div>
                    <div className="text-xs opacity-90">
                      ফ্ল্যাট {deliveryFlat}-এ ১-ট্যাপ এন্ট্রি
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* TAB 3: QR PASS SCANNER */}
      {activeTab === 'scan' && (
        <motion.div
          key="guard-scan"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <div className="lg:col-span-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 flex flex-col items-center text-center space-y-4">
            <div className="relative h-56 w-56 rounded-3xl bg-[#0E1413] flex items-center justify-center overflow-hidden border-2 border-[#E5A93C]">
              <QrCode size={88} className="text-white/30" />
              <motion.div
                animate={{ y: [-85, 85, -85] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-x-4 h-1 rounded-full bg-[#E5A93C] shadow-[0_0_12px_#E5A93C]"
              />
            </div>
            <p className="text-sm font-semibold">অতিথির QR কোড ক্যামেরার সামনে ধরুন</p>
            <div className="flex flex-wrap justify-center gap-2">
              {guestPasses.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleVerifyQr(p.passCode)}
                  className="min-h-[42px] rounded-xl px-3.5 text-xs font-bold text-white"
                  style={{ backgroundColor: accent.primary }}
                >
                  Simulate Scan: {p.passCode}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4">
            <h3 className="text-base font-bold">ম্যানুয়াল পাস কোড যাচাই</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="THK-GVH-5A-9042"
                className="flex-1 min-h-[50px] rounded-2xl bg-[var(--bg-elevated)] px-4 font-mono-tabular text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => handleVerifyQr(qrInput)}
                className="min-h-[50px] rounded-2xl px-5 text-sm font-bold text-white"
                style={{ backgroundColor: accent.primary }}
              >
                যাচাই
              </button>
            </div>

            {scanResult && (
              <div
                className={`rounded-2xl p-4 space-y-1 ${
                  scanResult.valid
                    ? 'bg-[#16A34A]/12 text-[#16A34A]'
                    : 'bg-[#DC2626]/12 text-[#DC2626]'
                }`}
              >
                <div className="text-base font-extrabold">{scanResult.message}</div>
                <div className="text-xs font-semibold">{scanResult.detail}</div>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* TAB 4: SHIFT & NIGHT PATROL CHECK-IN */}
      {activeTab === 'patrol' && (
        <motion.div
          key="guard-patrol"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold">শিফট সেলফি হাজিরা (Selfie Attendance)</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {shiftCheckedIn
                  ? 'আজকের ডিউটি শুরু: সকাল ০৭:০২ (ভেরিফায়েড)'
                  : 'ডিউটি শুরু করতে সেলফি চেক-ইন করুন'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShiftCheckedIn(true);
                onToast('সেলফি হাজিরা সফলভাবে রেকর্ড হয়েছে');
              }}
              className="min-h-[52px] rounded-2xl px-5 text-sm font-bold text-white flex items-center justify-center gap-2"
              style={{ backgroundColor: shiftCheckedIn ? '#16A34A' : accent.primary }}
            >
              <UserCheck size={18} />
              <span>{shiftCheckedIn ? 'হাজিরা সম্পন্ন হয়েছে' : 'সেলফি চেক-ইন দিন'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PATROL_POINTS.map((pt) => {
              const scannedAt = checkedPoints[pt.id];
              return (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => handlePatrolScan(pt.id, pt.bn)}
                  className={`min-h-[120px] rounded-3xl p-5 text-left border flex flex-col justify-between transition-all active:scale-[0.98] ${
                    scannedAt
                      ? 'bg-[#16A34A]/10 border-[#16A34A]/40'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <ShieldCheck
                      size={24}
                      className={scannedAt ? 'text-[#16A34A]' : 'text-[var(--text-secondary)]'}
                    />
                    <span className="text-xs font-mono-tabular font-bold">
                      {scannedAt ?? 'Pending'}
                    </span>
                  </div>
                  <div>
                    <div className="text-base font-extrabold">{pt.bn}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{pt.en} · Tap to Scan QR</div>
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
}

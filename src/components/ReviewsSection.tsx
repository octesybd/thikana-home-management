import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  History,
  MessageSquareQuote,
  RotateCcw,
  Star,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { AccentPreset, OwnerReview } from '../types/thikana';
import { getContrastText } from '../data/localization';

interface ReviewsSectionProps {
  reviews: OwnerReview[];
  accent: AccentPreset;
  canWriteReview?: boolean;
  defaultFlatNumber?: string;
  defaultTenantName?: string;
  defaultOwnerName?: string;
  leaseStartDate?: string;
  onSubmitReview?: (review: Omit<OwnerReview, 'id' | 'date'>) => void;
  onToast?: (msg: string) => void;
}

const MONTH_INDEX: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

function parseReviewDateToIso(dateStr: string): string {
  const cleaned = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return cleaned;
  const parts = cleaned.split(/\s+/);
  // Handles "Oct 2026" or "12 Dec 2026"
  if (parts.length === 2) {
    const m = MONTH_INDEX[parts[0].slice(0, 3).toLowerCase()] ?? '01';
    const y = parts[1];
    return `${y}-${m}-01`;
  }
  if (parts.length >= 3) {
    const d = parts[0].padStart(2, '0');
    const m = MONTH_INDEX[parts[1].slice(0, 3).toLowerCase()] ?? '01';
    const y = parts[2];
    return `${y}-${m}-${d}`;
  }
  return '2026-01-01';
}

const DEFAULT_REV_FROM = '2024-01-01';
const DEFAULT_REV_TO = '2027-12-31';

export function ReviewsSection({
  reviews,
  accent,
  canWriteReview = false,
  defaultFlatNumber = '4B',
  defaultTenantName = 'Rafiul Islam',
  defaultOwnerName = 'Tariq Hasan',
  leaseStartDate = '2025-03-01',
  onSubmitReview,
  onToast,
}: ReviewsSectionProps) {
  const btnTextColor = getContrastText(accent.primary);
  const [filter, setFilter] = useState<'all' | 'good' | 'critical'>('all');
  const [dateFrom, setDateFrom] = useState<string>(DEFAULT_REV_FROM);
  const [dateTo, setDateTo] = useState<string>(DEFAULT_REV_TO);
  const [showForm, setShowForm] = useState(false);

  const [ownerRating, setOwnerRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(4);
  const [wouldRecommend, setWouldRecommend] = useState(true);
  const [stayDuration, setStayDuration] = useState('1 Year 6 Months');
  const [comment, setComment] = useState('');

  const avgOwner = useMemo(() => {
    if (reviews.length === 0) return '0.0';
    return (reviews.reduce((s, r) => s + r.ownerRating, 0) / reviews.length).toFixed(1);
  }, [reviews]);

  const avgService = useMemo(() => {
    if (reviews.length === 0) return '0.0';
    return (reviews.reduce((s, r) => s + r.serviceRating, 0) / reviews.length).toFixed(1);
  }, [reviews]);

  const isFromStartActive = dateFrom === leaseStartDate && dateTo === DEFAULT_REV_TO;

  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      if (filter === 'good' && !(r.ownerRating >= 4 && r.serviceRating >= 4)) return false;
      if (filter === 'critical' && !(r.ownerRating <= 3 || r.serviceRating <= 3)) return false;
      const iso = parseReviewDateToIso(r.date);
      if (dateFrom && iso < dateFrom.slice(0, 7) + '-01') return false;
      if (dateTo && iso > dateTo) return false;
      return true;
    });
  }, [reviews, filter, dateFrom, dateTo]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || !onSubmitReview) return;
    onSubmitReview({
      flatNumber: defaultFlatNumber,
      buildingName: 'Greenview Heights',
      tenantName: defaultTenantName,
      ownerName: defaultOwnerName,
      stayDuration: stayDuration.trim() || '1 Year',
      ownerRating,
      serviceRating,
      wouldRecommend,
      comment: comment.trim(),
    });
    setComment('');
    setShowForm(false);
    onToast?.('Thank you! Your verified review is now visible to future tenants.');
  };

  return (
    <div className="space-y-4">
      {/* Summary Header & Unified Aligned Filter Bar */}
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold font-display flex items-center gap-2">
              <MessageSquareQuote size={18} style={{ color: accent.primary }} />
              <span>Owner & Overall Service Reviews</span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Verified feedback from departing tenants to help future residents evaluate the owner and building service
            </p>
          </div>
          {canWriteReview && onSubmitReview && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="min-h-[40px] rounded-xl px-3.5 text-xs font-bold shrink-0 whitespace-nowrap"
              style={{ backgroundColor: accent.primary, color: btnTextColor }}
            >
              {showForm ? 'Cancel Review' : 'Write Move-Out Review'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5">
            <div className="text-xs text-[var(--text-secondary)]">Owner Rating</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold tabular-nums text-[#EAB364]">
                {avgOwner}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">/ 5.0 ({reviews.length})</span>
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5">
            <div className="text-xs text-[var(--text-secondary)]">Overall Service</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className="text-2xl font-extrabold tabular-nums"
                style={{ color: accent.primary }}
              >
                {avgService}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">/ 5.0</span>
            </div>
          </div>
        </div>

        {/* Full-Width Balanced Sentiment Tabs + Date Range + From Start */}
        <div className="space-y-2.5 pt-1">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1">
            {(
              [
                { id: 'all', label: `All (${reviews.length})` },
                { id: 'good', label: 'Positive' },
                { id: 'critical', label: 'Mixed / Critical' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`min-h-[38px] rounded-lg px-2 text-xs font-bold transition-all whitespace-nowrap truncate ${
                  filter === item.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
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
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Reviews from date"
                className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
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
                aria-label="Reviews to date"
                className="w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-2.5 font-mono-tabular outline-none border border-[var(--border-hairline)]"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                setDateFrom(leaseStartDate);
                setDateTo(DEFAULT_REV_TO);
                onToast?.(`Showing reviews since lease start (${leaseStartDate})`);
              }}
              className={`min-h-[40px] rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 border whitespace-nowrap transition-all ${
                isFromStartActive
                  ? 'border-transparent shadow-sm'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)]'
              }`}
              style={
                isFromStartActive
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
                setFilter('all');
                setDateFrom(DEFAULT_REV_FROM);
                setDateTo(DEFAULT_REV_TO);
              }}
              className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw size={13} className="shrink-0" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Write Review Form (Unlocks upon move-out / leave notice) */}
      {showForm && canWriteReview && onSubmitReview && (
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-4"
        >
          <h4 className="text-sm font-bold">
            Rate Owner ({defaultOwnerName}) & Greenview Heights Service
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">
                Owner Fairness & Behavior ({ownerRating}/5)
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={`own-${star}`}
                    type="button"
                    onClick={() => setOwnerRating(star)}
                    aria-label={`Rate owner ${star} stars`}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center"
                  >
                    <Star
                      size={17}
                      className={star <= ownerRating ? 'text-[#EAB364] fill-[#EAB364]' : 'text-[var(--text-secondary)]'}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">
                Overall Building & Utility Service ({serviceRating}/5)
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={`srv-${star}`}
                    type="button"
                    onClick={() => setServiceRating(star)}
                    aria-label={`Rate service ${star} stars`}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center"
                  >
                    <Star
                      size={17}
                      className={star <= serviceRating ? 'text-[#10B981] fill-[#10B981]' : 'text-[var(--text-secondary)]'}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1.5">
              <span className="font-semibold text-[var(--text-secondary)]">Stay Duration</span>
              <input
                type="text"
                value={stayDuration}
                onChange={(e) => setStayDuration(e.target.value)}
                placeholder="e.g. 1 Year 8 Months"
                className="w-full min-h-[42px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-sm outline-none border border-[var(--border-hairline)]"
              />
            </label>
            <div className="space-y-1.5">
              <span className="font-semibold text-[var(--text-secondary)]">Would Rent Again?</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWouldRecommend(true)}
                  className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                    wouldRecommend
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  <ThumbsUp size={14} />
                  <span>Good Owner</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWouldRecommend(false)}
                  className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                    !wouldRecommend
                      ? 'bg-[#EF4444] text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  <ThumbsDown size={14} />
                  <span>Needs Improvement</span>
                </button>
              </div>
            </div>
          </div>

          <textarea
            required
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your honest experience about the owner, utility billing, security, and deposit return..."
            className="w-full rounded-xl bg-[var(--bg-elevated)] p-3.5 text-sm outline-none border border-[var(--border-hairline)]"
          />

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl text-sm font-bold"
            style={{ backgroundColor: accent.primary, color: btnTextColor }}
          >
            Publish Verified Review
          </button>
        </motion.form>
      )}

      {/* Review Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 text-center text-xs text-[var(--text-secondary)]">
            No reviews match the selected filter or date range.
          </div>
        ) : (
          filtered.map((rev) => (
            <div
              key={rev.id}
              className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold">{rev.tenantName}</h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Flat {rev.flatNumber} · Stayed {rev.stayDuration} · {rev.date}
                  </p>
                </div>
                <div className="text-right text-xs font-bold tabular-nums shrink-0">
                  <span className="text-[#EAB364]">Owner {rev.ownerRating}/5</span>
                  <span className="mx-1.5 text-[var(--text-secondary)]">·</span>
                  <span style={{ color: accent.primary }}>Service {rev.serviceRating}/5</span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{rev.comment}</p>

              <div className="text-[11px] font-semibold flex items-center gap-1.5 pt-0.5">
                {rev.wouldRecommend ? (
                  <span className="text-[#16A34A] flex items-center gap-1">
                    <ThumbsUp size={12} /> Recommends Owner & Building
                  </span>
                ) : (
                  <span className="text-[#EF4444] flex items-center gap-1">
                    <ThumbsDown size={12} /> Caution Advised
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

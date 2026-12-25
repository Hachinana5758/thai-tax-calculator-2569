import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Info,
  ShieldCheck,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import type { TaxResult } from '../types/tax';
import { formatPercent, formatRate, formatThb } from '../utils/format';

interface SummaryHeroProps {
  result: TaxResult;
  onGoToWhatIf: () => void;
  onGoToExport: () => void;
}

export function SummaryHero({ result, onGoToWhatIf, onGoToExport }: SummaryHeroProps) {
  const isRefund = result.balanceStatus === 'refund';
  const isPay = result.balanceStatus === 'pay';
  const isPnd90 = result.formType === 'ภ.ง.ด.90';

  const balanceCardStyle = isRefund
    ? 'border-emerald-border bg-emerald-soft text-emerald-dark'
    : isPay
      ? 'border-amber-border bg-amber-soft text-amber-dark'
      : 'border-accent-border bg-accent-soft text-accent-hover';

  const balanceTitle = isRefund
    ? 'คาดว่าจะได้เงินคืน'
    : isPay
      ? 'ต้องชำระภาษีเพิ่ม'
      : 'ภาษีพอดีกับที่หักไว้';

  const balanceIcon = isRefund ? (
    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-brand" />
  ) : isPay ? (
    <AlertTriangle className="h-5 w-5 shrink-0 text-amber-brand" />
  ) : (
    <ShieldCheck className="h-5 w-5 shrink-0 text-accent" />
  );

  return (
    <aside className="space-y-4 lg:sticky lg:top-36" aria-label="สรุปผลคำนวณภาษีสด">
      {/* Main Hero Card */}
      <div className="fintech-card overflow-hidden">
        <div className="bg-gradient-to-br from-brand via-brand to-accent px-5 py-5 text-white sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-sm font-semibold backdrop-blur-sm">
              <FileText className="h-4 w-4" />
              แบบ {result.formType}
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-medium">
              {result.method2Applies ? 'วิธีที่ 2 (0.5%)' : 'วิธีที่ 1 (ขั้นบันได)'}
            </span>
          </div>

          <div className="mt-4">
            <p className="text-sm font-medium text-white/85">ภาษีที่ต้องชำระทั้งปี (ประเมิน)</p>
            <p
              data-testid="summary-tax-payable"
              className="mt-1 text-4xl font-bold tracking-tight tabular-nums sm:text-[42px]"
            >
              {formatThb(result.taxPayable)}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/20 pt-3.5 text-sm">
            <div>
              <p className="text-white/75">อัตราภาษีเฉลี่ย</p>
              <p className="text-lg font-bold tabular-nums">
                {formatPercent(result.effectiveRate, 1)}
              </p>
            </div>
            <div>
              <p className="text-white/75">ฐานภาษีสูงสุด (Marginal)</p>
              <p className="text-lg font-bold tabular-nums">
                {result.method2Applies ? '0.5% เหมา' : formatRate(result.marginalRate)}
              </p>
            </div>
          </div>
        </div>

        {/* WHT Balance Banner */}
        <div className="p-5 sm:px-6">
          <div className={`rounded-2xl border p-4 ${balanceCardStyle}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {balanceIcon}
                <span className="text-[15px] font-semibold">{balanceTitle}</span>
              </div>
              <span
                data-testid="summary-balance"
                className="text-2xl font-bold tabular-nums"
              >
                {isRefund ? '+' : ''}
                {formatThb(Math.abs(result.balance))}
              </span>
            </div>
            <p className="mt-1.5 text-sm opacity-90 tabular-nums">
              หัก ณ ที่จ่ายแล้ว (50 ทวิ) {formatThb(result.withholdingTax)}
              {result.balanceStatus === 'even' && ' — ไม่ต้องจ่ายเพิ่มและไม่ได้รับคืน'}
            </p>
          </div>

          {/* Method 2 Alert Badge */}
          {result.method2Applies && (
            <div
              data-testid="method2-alert"
              className="mt-3 flex items-start gap-2.5 rounded-2xl border border-accent-border bg-accent-soft p-3.5 text-sm text-ink"
            >
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-accent-hover" />
              <div>
                <p className="font-bold text-accent-hover">
                  ใช้วิธีที่ 2 (เหมา 0.5% รายได้นอกจาก 40(1))
                </p>
                <p className="mt-0.5 text-ink-secondary leading-relaxed">
                  {result.method2Reason} (วิธีที่ 1: {formatThb(result.method1Tax)} vs วิธีที่ 2:{' '}
                  {formatThb(result.method2Raw)})
                </p>
              </div>
            </div>
          )}

          {!result.method2Applies && result.method2Eligible && (
            <div
              data-testid="method2-eligible-info"
              className="mt-3 flex items-start gap-2.5 rounded-2xl border border-border-subtle bg-surface-muted p-3 text-sm text-ink-secondary"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-hover" />
              <p className="leading-relaxed">
                ตรวจวิธีที่ 2 แล้ว: <strong className="text-ink">{result.method2Reason}</strong>{' '}
                (0.5% = {formatThb(result.method2Raw)})
              </p>
            </div>
          )}

          {/* Key Figures Breakdown */}
          <dl className="mt-4 space-y-2.5 text-[15px]">
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">รวมเงินได้ทั้งปี</dt>
              <dd className="font-semibold text-ink tabular-nums">
                {formatThb(result.totalGross)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">หักค่าใช้จ่าย</dt>
              <dd className="font-semibold text-ink-secondary tabular-nums">
                -{formatThb(result.totalExpense)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">หักค่าลดหย่อนรวม</dt>
              <dd className="font-semibold text-emerald-dark tabular-nums">
                -{formatThb(result.deductions.totalDeductions)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-border-subtle pt-2.5">
              <dt className="font-bold text-ink">เงินได้สุทธิ</dt>
              <dd className="text-lg font-bold text-brand tabular-nums">
                {formatThb(result.netIncome)}
              </dd>
            </div>
          </dl>

          {/* Take Home */}
          <div className="mt-4 flex items-center justify-between rounded-xl bg-surface-muted px-3.5 py-3">
            <div className="flex items-center gap-2 text-sm font-medium text-ink-secondary">
              <Wallet className="h-4 w-4 text-brand" />
              <span>เหลือสุทธิต่อเดือน (เฉลี่ย)</span>
            </div>
            <span className="text-lg font-bold text-ink tabular-nums">
              {formatThb(result.monthlyNetAfterTax)}
            </span>
          </div>

          {/* Distance to Lower Bracket Tip */}
          {!result.method2Applies && result.amountToNextLowerBracket > 0 && result.marginalRate > 0 && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5 text-sm text-ink">
              <TrendingDown className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <p className="leading-relaxed">
                ลดหย่อนเพิ่มอีก{' '}
                <strong className="font-bold text-brand tabular-nums">
                  {formatThb(result.amountToNextLowerBracket)}
                </strong>{' '}
                เพื่อขยับลงฐานภาษีที่ต่ำกว่า
              </p>
            </div>
          )}

          {/* Quick Form Guidance */}
          <p className="mt-3 text-sm text-ink-muted">
            {isPnd90
              ? 'มีรายได้นอกจากเงินเดือน 40(1) จึงแนะนำให้ยื่นแบบ ภ.ง.ด.90'
              : 'มีรายได้เฉพาะเงินเดือน/โบนัส 40(1) จึงแนะนำให้ยื่นแบบ ภ.ง.ด.91'}
          </p>

          {/* Action Buttons */}
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <button
              type="button"
              onClick={onGoToWhatIf}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm shadow-brand/20 transition hover:bg-brand-hover"
            >
              <span>จำลองแผนลดหย่อนเพิ่ม</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onGoToExport}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-white px-4 py-2.5 text-[15px] font-semibold text-ink transition hover:border-brand-border hover:bg-brand-soft hover:text-brand"
            >
              <span>ดูสรุป & ส่งออก PDF / CSV</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

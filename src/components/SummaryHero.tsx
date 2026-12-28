import {
  AlertTriangle,
  ArrowRight,
  Info,
  TrendingDown,
  Users,
} from 'lucide-react';
import type { TaxResult } from '../types/tax';
import { formatPercent, formatRate, formatThb, formatThbSmart } from '../utils/format';

interface SummaryHeroProps {
  result: TaxResult;
  onGoToWhatIf: () => void;
  onGoToExport: () => void;
}

export function SummaryHero({ result, onGoToWhatIf, onGoToExport }: SummaryHeroProps) {
  const isRefund = result.balanceStatus === 'refund';
  const isPay = result.balanceStatus === 'pay';
  const isPnd90 = result.formType === 'ภ.ง.ด.90';

  const heroTitle = isRefund
    ? 'คาดว่าจะได้เงินคืน'
    : isPay
      ? 'ต้องชำระภาษีเพิ่ม'
      : 'ภาษีพอดีกับที่หักไว้';

  const heroAmountColor = isRefund
    ? 'text-[#4ADE80]'
    : isPay
      ? 'text-[#FCD34D]'
      : 'text-white';

  return (
    <aside className="space-y-4 lg:sticky lg:top-40" aria-label="สรุปผลคำนวณภาษีสด">
      <div className="fintech-card overflow-hidden">
        {/* Deep Obsidian-Teal Hero Panel with Glowing Emerald Wave Mesh */}
        <div className="hero-obsidian px-6 py-6 text-white">
          <svg
            className="pointer-events-none absolute -right-8 -top-6 h-56 w-64 opacity-50"
            viewBox="0 0 260 220"
            fill="none"
            aria-hidden="true"
          >
            <path d="M120,-10 C220,30 245,110 150,220" stroke="#2DD4BF" strokeWidth="1" strokeOpacity="0.45" />
            <path d="M135,-10 C230,38 250,118 162,225" stroke="#34D399" strokeWidth="1" strokeOpacity="0.4" />
            <path d="M150,-10 C240,46 255,126 174,230" stroke="#4ADE80" strokeWidth="1" strokeOpacity="0.35" />
            <path d="M165,-10 C248,54 258,134 186,232" stroke="#10B981" strokeWidth="1" strokeOpacity="0.3" />
            <path d="M180,-10 C255,62 260,142 198,234" stroke="#14B8A6" strokeWidth="1" strokeOpacity="0.25" />
            <path d="M105,0 C205,24 238,100 138,215" stroke="#34D399" strokeWidth="1.2" strokeOpacity="0.35" />
            <path d="M90,12 C190,18 232,92 126,212" stroke="#2DD4BF" strokeWidth="0.9" strokeOpacity="0.25" />
            <path d="M155,20 C220,90 210,160 110,220" stroke="#4ADE80" strokeWidth="0.8" strokeOpacity="0.3" />
          </svg>

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[15px] font-medium text-white/90">{heroTitle}</p>
              <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-white/90 backdrop-blur-sm">
                ประมาณการ
              </span>
            </div>

            <p
              data-testid="summary-balance"
              className={`mt-1.5 text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums leading-none ${heroAmountColor}`}
            >
              {isRefund ? '+' : ''}
              {formatThbSmart(Math.abs(result.balance))}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-4 text-sm">
              <div>
                <p className="text-white/75">อัตราภาษีเฉลี่ย</p>
                <p className="mt-0.5 text-2xl font-bold tabular-nums text-white">
                  {formatPercent(result.effectiveRate, 1)}
                </p>
              </div>
              <div className="border-l border-white/15 pl-4">
                <p className="text-white/75">ฐานภาษีสูงสุด</p>
                <p className="mt-0.5 text-2xl font-bold tabular-nums text-white">
                  {result.method2Applies ? '0.5% เหมา' : formatRate(result.marginalRate)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Crisp White Breakdown Body */}
        <div className="p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-ink">สรุปการคำนวณ</h3>
            <span className="rounded-full border border-emerald-border bg-emerald-soft px-2.5 py-0.5 text-xs font-bold text-emerald-dark">
              {result.formType}
            </span>
          </div>

          {/* Primary Tax & WHT Rows */}
          <dl className="space-y-2.5 text-[15px]">
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">ภาษีทั้งปี (ประเมิน)</dt>
              <dd
                data-testid="summary-tax-payable"
                className="font-bold text-ink tabular-nums"
              >
                {formatThbSmart(result.taxPayable)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">หัก ณ ที่จ่ายแล้ว (50 ทวิ)</dt>
              <dd className="font-semibold text-ink tabular-nums">
                {formatThbSmart(result.withholdingTax)}
              </dd>
            </div>
            {result.pnd94TaxPaid > 0 && (
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">ภาษีครึ่งปี (ภ.ง.ด.94)</dt>
                <dd
                  data-testid="summary-pnd94-credit"
                  className="font-semibold text-emerald-dark tabular-nums"
                >
                  -{formatThbSmart(result.pnd94TaxPaid)}
                </dd>
              </div>
            )}
            {result.dividendTaxCredit > 0 && (
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">เครดิตภาษีปันผล (§47 ทวิ)</dt>
                <dd
                  data-testid="summary-dividend-credit"
                  className="font-semibold text-emerald-dark tabular-nums"
                >
                  -{formatThbSmart(result.dividendTaxCredit)}
                </dd>
              </div>
            )}
            {result.foreignTaxCredit > 0 && (
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">เครดิตภาษีต่างประเทศ (DTA)</dt>
                <dd
                  data-testid="summary-foreign-credit"
                  className="font-semibold text-emerald-dark tabular-nums"
                >
                  -{formatThbSmart(result.foreignTaxCredit)}
                </dd>
              </div>
            )}
          </dl>

          {/* Income & Deduction Rows */}
          <dl className="mt-4 space-y-2.5 border-t border-border-subtle pt-4 text-[15px]">
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">รายได้ทั้งปี</dt>
              <dd className="font-semibold text-ink tabular-nums">
                {formatThbSmart(result.totalGross)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">ค่าใช้จ่าย</dt>
              <dd className="font-semibold text-ink tabular-nums">
                -{formatThbSmart(result.totalExpense)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">ค่าลดหย่อน</dt>
              <dd className="font-semibold text-ink tabular-nums">
                -{formatThbSmart(result.deductions.totalDeductions)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-border-subtle pt-3">
              <dt className="text-base font-bold text-ink">เงินได้สุทธิ</dt>
              <dd className="text-xl font-extrabold text-brand tabular-nums">
                {formatThbSmart(result.netIncome)}
              </dd>
            </div>
          </dl>

          {/* Method 2 Alert Badge */}
          {result.method2Applies && (
            <div
              data-testid="method2-alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-border bg-amber-soft p-3 text-sm text-ink"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-brand" />
              <div>
                <p className="font-bold text-amber-dark">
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
              className="mt-4 flex items-start gap-2 rounded-xl border border-border-subtle bg-surface-muted p-3 text-sm text-ink-secondary"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <p className="leading-relaxed">
                ตรวจวิธีที่ 2 แล้ว: <strong className="text-ink">{result.method2Reason}</strong>{' '}
                (0.5% = {formatThb(result.method2Raw)})
              </p>
            </div>
          )}

          {/* Distance to Lower Bracket Tip */}
          {!result.method2Applies && result.amountToNextLowerBracket > 0 && result.marginalRate > 0 && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5 text-sm text-ink">
              <TrendingDown className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <p className="leading-relaxed">
                ลดหย่อนเพิ่มอีก{' '}
                <strong className="font-bold text-brand tabular-nums">
                  {formatThb(result.amountToNextLowerBracket)}
                </strong>{' '}
                เพื่อลงฐานภาษีที่ต่ำกว่า
              </p>
            </div>
          )}

          {/* Compact Spouse Joint vs Separate Recommendation */}
          {result.jointComparison && (() => {
            const jc = result.jointComparison;
            const rec =
              jc.recommendedMode === 'separate'
                ? jc.separate
                : jc.recommendedMode === 'joint_all'
                  ? jc.jointAll
                  : jc.jointNon40_1;
            return (
              <div
                data-testid="summary-spouse-comparison"
                className="mt-4 rounded-xl border border-border-subtle bg-surface-muted/70 p-3 text-sm"
              >
                <div className="flex items-center gap-2 font-bold text-ink">
                  <Users className="h-4 w-4 shrink-0 text-brand" />
                  <span>คำแนะนำคู่สมรส: {rec.label}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs text-ink-secondary">
                  <span>ภาษีรวมแยกยื่น vs ดีที่สุด</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {formatThb(jc.separate.totalTax)} → {formatThb(jc.bestTotalTax)}
                  </span>
                </div>
                {jc.maxSavingsVsSeparate > 0 && (
                  <p className="mt-1 text-xs font-semibold text-emerald-dark tabular-nums">
                    ประหยัดกว่าแยกยื่น {formatThb(jc.maxSavingsVsSeparate)}
                  </p>
                )}
              </div>
            );
          })()}

          {/* Action Buttons */}
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={onGoToWhatIf}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-[15px] font-semibold text-white shadow-sm transition hover:bg-brand-hover"
            >
              <span>จำลองแผนลดหย่อน</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onGoToExport}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-white px-4 py-3 text-[15px] font-semibold text-brand transition hover:bg-brand-soft"
            >
              <span>สรุปและส่งออก</span>
            </button>
          </div>

          <p className="mt-3 text-center text-xs text-ink-muted">
            {isPnd90
              ? 'มีรายได้นอกจาก 40(1) แนะนำยื่นแบบ ภ.ง.ด.90'
              : 'มีเฉพาะเงินเดือน/โบนัส 40(1) แนะนำยื่นแบบ ภ.ง.ด.91'}
          </p>
        </div>
      </div>
    </aside>
  );
}

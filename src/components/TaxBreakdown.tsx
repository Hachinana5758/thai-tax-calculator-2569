import { Layers, Scale } from 'lucide-react';
import type { TaxResult } from '../types/tax';
import { formatRate, formatThb } from '../utils/format';

interface TaxBreakdownProps {
  result: TaxResult;
}

export function TaxBreakdown({ result }: TaxBreakdownProps) {
  return (
    <div className="space-y-5">
      {/* Method 1 vs Method 2 Comparison Card (shown whenever non-40(1) gross > 0) */}
      {result.non40_1Gross > 0 && (
        <section
          data-testid="method-comparison-card"
          className="fintech-card p-5 sm:p-6"
          aria-labelledby="method-comp-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent-hover">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <h3 id="method-comp-heading" className="text-lg font-bold text-ink">
                  เปรียบเทียบวิธีที่ 1 vs วิธีที่ 2 (เหมา 0.5%)
                </h3>
                <p className="text-sm text-ink-secondary">
                  กฎหมายกำหนดให้เปรียบเทียบเมื่อมีรายได้นอกจาก 40(1) ตั้งแต่ 120,000 บาทขึ้นไป
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-sm font-bold border ${
                result.method2Applies
                  ? 'border-accent-border bg-accent-soft text-accent-hover'
                  : 'border-emerald-border bg-emerald-soft text-emerald-dark'
              }`}
            >
              {result.method2Applies ? 'ใช้วิธีที่ 2' : 'ใช้วิธีที่ 1'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div
              className={`rounded-2xl border p-4 ${
                !result.method2Applies
                  ? 'border-brand-border bg-brand-soft/60'
                  : 'border-border-subtle bg-surface-muted/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink-secondary">
                  วิธีที่ 1 (อัตราก้าวหน้า)
                </span>
                {!result.method2Applies && (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">
                    เลือกใช้
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-2xl font-bold text-ink tabular-nums">
                {formatThb(result.method1Tax)}
              </p>
              <p className="mt-1 text-sm text-ink-muted tabular-nums">
                จากเงินได้สุทธิ {formatThb(result.netIncome)}
              </p>
            </div>

            <div
              className={`rounded-2xl border p-4 ${
                result.method2Applies
                  ? 'border-accent-border bg-accent-soft'
                  : 'border-border-subtle bg-surface-muted/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink-secondary">
                  วิธีที่ 2 (0.5% รายได้นอกจาก 40(1))
                </span>
                {result.method2Applies && (
                  <span className="rounded-full bg-accent-hover px-2 py-0.5 text-xs font-semibold text-white">
                    เลือกใช้
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-2xl font-bold text-ink tabular-nums">
                {formatThb(result.method2Raw)}
              </p>
              <p className="mt-1 text-sm text-ink-muted tabular-nums">
                จากรายได้นอกจาก 40(1) = {formatThb(result.non40_1Gross)}
              </p>
            </div>
          </div>

          <p className="mt-3 rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm text-ink-secondary">
            <strong className="text-ink">เหตุผล:</strong> {result.method2Reason} (เกณฑ์ยกเว้นวิธีที่ 2 คือ
            ภาษีวิธีที่ 2 ไม่เกิน 5,000 บาท หรือรายได้นอกจาก 40(1) ไม่เกิน 1,000,000 บาท)
          </p>
        </section>
      )}

      {/* Progressive Bracket Table */}
      <section className="fintech-card overflow-hidden" aria-labelledby="bracket-table-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6 border-b border-border-subtle">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h3 id="bracket-table-heading" className="text-lg font-bold text-ink">
                ตารางคำนวณภาษีแบบขั้นบันได (ปีภาษี 2569)
              </h3>
              <p className="text-sm text-ink-secondary">
                คำนวณจากเงินได้สุทธิ {formatThb(result.netIncome)} • ภาษีวิธีที่ 1 รวม{' '}
                {formatThb(result.method1Tax)}
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[15px]">
            <thead className="bg-surface-muted text-sm font-semibold text-ink-secondary">
              <tr>
                <th className="px-5 py-3 sm:px-6">ช่วงเงินได้สุทธิ (บาท)</th>
                <th className="px-4 py-3 text-center">อัตราภาษี</th>
                <th className="px-4 py-3 text-right">เงินได้ในช่วงนี้</th>
                <th className="px-5 py-3 text-right sm:px-6">ภาษีในช่วงนี้</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {result.brackets.map((b) => {
                const isActive = b.isCurrent;
                const hasAmount = b.taxableInBand > 0;
                return (
                  <tr
                    key={b.index}
                    className={
                      isActive
                        ? 'bg-brand-soft/80 font-semibold text-ink'
                        : hasAmount
                          ? 'bg-white text-ink'
                          : 'bg-white text-ink-muted'
                    }
                  >
                    <td className="px-5 py-3 sm:px-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{b.label}</span>
                        {isActive && (
                          <span className="inline-flex rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-white">
                            ฐานสูงสุดของคุณ
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">
                      <span
                        className={`inline-flex rounded-lg px-2.5 py-0.5 text-sm font-semibold ${
                          isActive
                            ? 'bg-brand text-white'
                            : hasAmount
                              ? 'bg-accent-soft text-accent-hover'
                              : 'bg-surface-muted text-ink-muted'
                        }`}
                      >
                        {b.rate === 0 ? 'ยกเว้น' : formatRate(b.rate)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {hasAmount ? formatThb(b.taxableInBand) : '—'}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums sm:px-6">
                      {b.tax > 0 ? (
                        <span className={isActive ? 'font-bold text-brand' : 'font-semibold'}>
                          {formatThb(b.tax)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-surface-muted/80 font-bold text-ink border-t border-border-strong">
              <tr>
                <td colSpan={3} className="px-5 py-3.5 text-right sm:px-6">
                  รวมภาษีตามวิธีที่ 1 (อัตราก้าวหน้า)
                </td>
                <td className="px-5 py-3.5 text-right text-lg text-brand tabular-nums sm:px-6">
                  {formatThb(result.method1Tax)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}

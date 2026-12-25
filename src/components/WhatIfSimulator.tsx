import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import type { SimulatorDeltas, TaxInput, TaxResult } from '../types/tax';
import { formatPercent, formatThb } from '../utils/format';
import {
  getTaxSavingOpportunities,
  simulateAdditionalDeductions,
} from '../utils/taxEngine';

interface WhatIfSimulatorProps {
  input: TaxInput;
  result: TaxResult;
  onApplySimulated: (simulatedInput: TaxInput, taxSaved: number) => void;
}

interface SliderConfig {
  key: keyof SimulatorDeltas;
  label: string;
  helper: string;
  max: number;
  step: number;
}

const SLIDER_CONFIGS: SliderConfig[] = [
  {
    key: 'thaiEsgNew',
    label: 'ซื้อ Thai ESG / ESGX เพิ่ม',
    helper: 'สูงสุด 30% ของเงินได้ ไม่เกิน 300,000 บาท (แยกวงเงินจากเกษียณ)',
    max: 300_000,
    step: 5_000,
  },
  {
    key: 'rmf',
    label: 'ซื้อกองทุน RMF เพิ่ม',
    helper: 'สูงสุด 30% ของเงินได้ และรวมกลุ่มเกษียณไม่เกิน 500,000 บาท',
    max: 300_000,
    step: 5_000,
  },
  {
    key: 'annuity',
    label: 'ซื้อประกันบำนาญเพิ่ม (Annuity)',
    helper: 'เติมช่องว่างประกันชีวิต+สุขภาพ 100k ก่อน ส่วนที่เหลือเข้าวงเงินเกษียณ 500k (สูงสุด 15% ไม่เกิน 200,000 บาท)',
    max: 300_000,
    step: 5_000,
  },
  {
    key: 'solar',
    label: 'ติดตั้ง Solar Rooftop ปี 2569',
    helper: 'ระบบ On-Grid ≤ 10 kWp มี e-Tax Invoice สูงสุด 200,000 บาท',
    max: 200_000,
    step: 10_000,
  },
  {
    key: 'donationEdu',
    label: 'บริจาค e-Donation การศึกษา/รพ.รัฐ (2 เท่า)',
    helper: 'คิดสิทธิ์ 2 เท่า แต่รวม e-Donation ทั้งหมดไม่เกิน 10% ของเงินได้หลังหักอื่น ๆ',
    max: 50_000,
    step: 1_000,
  },
];

const EMPTY_DELTAS: SimulatorDeltas = {
  thaiEsgNew: 0,
  rmf: 0,
  annuity: 0,
  solar: 0,
  donationEdu: 0,
};

export function WhatIfSimulator({
  input,
  result,
  onApplySimulated,
}: WhatIfSimulatorProps) {
  const [deltas, setDeltas] = useState<SimulatorDeltas>(EMPTY_DELTAS);

  const sim = useMemo(
    () => simulateAdditionalDeductions(input, deltas),
    [input, deltas],
  );

  const opportunities = useMemo(
    () => getTaxSavingOpportunities(input, result),
    [input, result],
  );

  const totalExtraCash = SLIDER_CONFIGS.reduce(
    (sum, s) => sum + (deltas[s.key] ?? 0),
    0,
  );
  const extraCashRatio = totalExtraCash > 0 ? sim.taxSaved / totalExtraCash : 0;

  const maxTaxBar = Math.max(sim.before.taxPayable, sim.after.taxPayable, 1);
  const beforePct = (sim.before.taxPayable / maxTaxBar) * 100;
  const afterPct = (sim.after.taxPayable / maxTaxBar) * 100;

  const setSlider = (key: keyof SimulatorDeltas, value: number) => {
    setDeltas((prev) => ({ ...prev, [key]: value }));
  };

  const handleApply = () => {
    onApplySimulated(sim.simulatedInput, sim.taxSaved);
    setDeltas(EMPTY_DELTAS);
  };

  const handleReset = () => {
    setDeltas(EMPTY_DELTAS);
  };

  const priorityStyle = (priority: 'high' | 'medium' | 'low') => {
    if (priority === 'high') {
      return 'border-emerald-border bg-emerald-soft text-emerald-dark';
    }
    if (priority === 'medium') {
      return 'border-accent-border bg-accent-soft text-accent-hover';
    }
    return 'border-border-subtle bg-surface-muted text-ink-secondary';
  };

  return (
    <div className="space-y-6">
      {/* Intro + Live Comparison Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive Cap-Aware Sliders */}
        <section
          className="fintech-card p-5 sm:p-6 lg:col-span-7"
          aria-labelledby="whatif-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <div>
                <h2 id="whatif-heading" className="text-xl font-bold text-ink">
                  จำลองแผนลดหย่อนเพิ่มเติม (What-If)
                </h2>
                <p className="text-sm text-ink-secondary">
                  เลื่อนแถบเพื่อดูผลประหยัดภาษีจริง — คำนวณผ่าน Engine หลักและเคารพทุกเพดานกฎหมาย
                </p>
              </div>
            </div>
            {totalExtraCash > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-white px-3 py-1.5 text-sm font-medium text-ink-secondary hover:bg-surface-muted"
              >
                <RotateCcw className="h-4 w-4" />
                ล้างค่าจำลอง
              </button>
            )}
          </div>

          <div className="mt-6 space-y-5">
            {SLIDER_CONFIGS.map((slider) => {
              const currentVal = deltas[slider.key] ?? 0;
              return (
                <div
                  key={slider.key}
                  className="rounded-2xl border border-border-subtle bg-surface-muted/40 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor={`slider-${slider.key}`}
                      className="text-[15px] font-bold text-ink"
                    >
                      {slider.label}
                    </label>
                    <span className="rounded-lg bg-brand-soft px-3 py-0.5 text-base font-bold text-brand tabular-nums">
                      +{formatThb(currentVal)}
                    </span>
                  </div>
                  <input
                    id={`slider-${slider.key}`}
                    type="range"
                    min={0}
                    max={slider.max}
                    step={slider.step}
                    value={currentVal}
                    onChange={(e) => setSlider(slider.key, Number(e.target.value))}
                    className="fintech-slider mt-3"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-xs text-ink-muted tabular-nums">
                    <span>฿0</span>
                    <span>+{formatThb(slider.max)}</span>
                  </div>
                  <p className="mt-1 text-sm text-ink-secondary">{slider.helper}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Before vs After Result Panel */}
        <section
          className="fintech-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-5"
          aria-labelledby="sim-result-heading"
        >
          <div>
            <h3 id="sim-result-heading" className="text-lg font-bold text-ink">
              เปรียบเทียบก่อน vs หลังวางแผน
            </h3>
            <p className="mt-0.5 text-sm text-ink-secondary">
              เงินลงทุน/บริจาคเพิ่มรวม{' '}
              <strong className="text-ink tabular-nums">{formatThb(totalExtraCash)}</strong>
            </p>

            {/* Saved Tax Hero Badge */}
            <div className="mt-4 rounded-2xl border border-emerald-border bg-emerald-soft p-5">
              <div className="flex items-center gap-2 text-emerald-dark">
                <TrendingDown className="h-5 w-5" />
                <span className="text-sm font-semibold">ประหยัดภาษีได้เพิ่มขึ้น</span>
              </div>
              <p
                data-testid="sim-tax-saved"
                className="mt-1 text-4xl font-bold text-emerald-dark tabular-nums"
              >
                {formatThb(sim.taxSaved)}
              </p>
              <p
                data-testid="sim-extra-cash-pct"
                className="mt-1 text-sm text-emerald-dark/90 tabular-nums"
              >
                {totalExtraCash > 0
                  ? `ประหยัดภาษี ≈ ${formatPercent(extraCashRatio, 1)} ของเงินที่ลงเพิ่ม`
                  : 'ลองเลื่อนแถบด้านซ้ายเพื่อคำนวณผลประหยัดภาษี'}
              </p>
              {totalExtraCash > 0 && sim.before.taxPayable > 0 && (
                <p
                  data-testid="sim-bill-reduction-pct"
                  className="mt-0.5 text-xs text-emerald-dark/80 tabular-nums"
                >
                  ลดภาระภาษีลง {formatPercent(sim.effectiveSavingsPct, 1)} จากภาษีเดิม
                </p>
              )}
            </div>

            {/* Visual Before/After Bars */}
            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-ink-secondary">ภาษีก่อนวางแผน</span>
                  <span className="font-bold text-ink tabular-nums">
                    {formatThb(sim.before.taxPayable)}
                  </span>
                </div>
                <div className="mt-1.5 h-5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-slate-400 transition-all duration-300"
                    style={{ width: `${beforePct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-brand">ภาษีหลังวางแผน</span>
                  <span className="font-bold text-brand tabular-nums">
                    {formatThb(sim.after.taxPayable)}
                  </span>
                </div>
                <div className="mt-1.5 h-5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all duration-300"
                    style={{ width: `${afterPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Detail Metrics */}
            <dl className="mt-5 space-y-2.5 border-t border-border-subtle pt-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">เงินได้สุทธิ (ก่อน → หลัง)</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatThb(sim.before.netIncome)} → {formatThb(sim.after.netIncome)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">อัตราภาษีเฉลี่ย</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatPercent(sim.before.effectiveRate, 1)} →{' '}
                  {formatPercent(sim.after.effectiveRate, 1)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">ยอดหักลดหย่อนใช้จริงเพิ่ม</dt>
                <dd className="font-semibold text-emerald-dark tabular-nums">
                  +{formatThb(sim.after.deductions.totalDeductions - sim.before.deductions.totalDeductions)}
                </dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            disabled={totalExtraCash <= 0}
            onClick={handleApply}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-base font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-border-strong disabled:text-ink-muted disabled:shadow-none"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>นำแผนนี้ไปใช้จริง</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </div>

      {/* Tax Saving Optimizer */}
      <section className="fintech-card p-5 sm:p-6" aria-labelledby="optimizer-heading">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-soft text-emerald-dark">
            <Lightbulb className="h-5 w-5" />
          </div>
          <div>
            <h3 id="optimizer-heading" className="text-xl font-bold text-ink">
              ลดภาษีเพิ่มได้อีกเท่าไหร่? (Tax Saving Optimizer)
            </h3>
            <p className="text-sm text-ink-secondary">
              เรียงลำดับช่องทางลดหย่อนที่ยังเหลือสิทธิ์และช่วยประหยัดภาษีได้คุ้มค่าที่สุด
            </p>
          </div>
        </div>

        {opportunities.length === 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-border bg-emerald-soft p-5 text-emerald-dark">
            <Sparkles className="h-6 w-6 shrink-0" />
            <div>
              <p className="font-bold">คุณไม่ต้องเสียภาษีเพิ่มแล้ว หรือใช้สิทธิ์เต็มทุกหมวดแล้ว</p>
              <p className="text-sm opacity-90">
                สามารถตรวจสอบรายละเอียดสรุปและส่งออกรายงานในแท็บ &ldquo;สรุป & ส่งออก&rdquo; ได้เลย
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {opportunities.map((opp) => (
              <div
                key={opp.id}
                className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface-muted/40 p-4 transition hover:border-brand-border hover:bg-white"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${priorityStyle(
                        opp.priority,
                      )}`}
                    >
                      {opp.priority === 'high'
                        ? 'แนะนำสูงสุด'
                        : opp.priority === 'medium'
                          ? 'คุ้มค่า'
                          : 'ทางเลือกเสริม'}
                    </span>
                    {opp.multiplier > 1 && (
                      <span className="rounded-full bg-amber-soft px-2 py-0.5 text-xs font-bold text-amber-dark border border-amber-border">
                        สิทธิ์ {opp.multiplier} เท่า
                      </span>
                    )}
                  </div>
                  <h4 className="mt-2.5 text-base font-bold text-ink">{opp.title}</h4>
                  <p className="mt-1 text-sm text-ink-secondary leading-relaxed">
                    {opp.description}
                  </p>
                </div>

                <div className="mt-4 border-t border-border-subtle pt-3 text-sm tabular-nums">
                  <div className="flex items-center justify-between text-ink-secondary">
                    <span>สิทธิ์คงเหลือ</span>
                    <span className="font-semibold text-ink">
                      {formatThb(opp.remainingRoom)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-emerald-dark font-medium">ประหยัดภาษีเพิ่มได้สูงสุด</span>
                    <span className="text-lg font-bold text-emerald-dark">
                      {formatThb(opp.estimatedTaxSaved)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

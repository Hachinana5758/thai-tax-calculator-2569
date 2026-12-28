import { useState } from 'react';
import {
  ChevronDown,
  HeartHandshake,
  Home,
  Info,
  Leaf,
  PiggyBank,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { TAX_CAPS_2569 } from '../constants/taxRules2569';
import type { DeductionInput, SolarEligibility, TaxInput, TaxResult } from '../types/tax';
import { CurrencyInput } from './CurrencyInput';
import { formatThb, formatThbSmart, safeNonNegativeInt } from '../utils/format';
import { calculateEsgxAnnualFromLtf, suggestSsoAnnualByMonths } from '../utils/taxEngine';

interface DeductionSectionProps {
  input: TaxInput;
  result: TaxResult;
  onChange: (updater: (prev: TaxInput) => TaxInput) => void;
}

type GroupKey = 'family' | 'protection' | 'retirement' | 'esg_green' | 'donation';

interface MoneyFieldProps {
  id: string;
  label: string;
  value: number;
  maxHint?: string;
  helper?: string;
  onValueChange: (val: number) => void;
  actionButton?: React.ReactNode;
}

function MoneyField({
  id,
  label,
  value,
  maxHint,
  helper,
  onValueChange,
  actionButton,
}: MoneyFieldProps) {
  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
        <label htmlFor={id} className="text-[15px] font-semibold text-ink">
          {label}
        </label>
        {maxHint && (
          <span className="text-sm font-medium text-ink-muted tabular-nums">{maxHint}</span>
        )}
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
            ฿
          </span>
          <CurrencyInput
            id={id}
            value={value}
            placeholder="0.00"
            onValueChange={onValueChange}
            className="w-full rounded-xl border border-border-subtle bg-white py-2.5 pl-9 pr-3.5 text-base font-semibold text-ink tabular-nums transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>
        {actionButton}
      </div>
      {helper && <p className="mt-1 text-sm text-ink-muted leading-snug">{helper}</p>}
    </div>
  );
}

interface CapBarProps {
  label: string;
  used: number;
  limit: number;
  remaining: number;
  percent: number;
  note?: string;
}

function CapProgressBar({ label, used, limit, remaining, percent, note }: CapBarProps) {
  const isFull = limit > 0 && remaining <= 0;
  return (
    <div className="rounded-xl border border-border-subtle bg-surface-muted/50 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-ink">{label}</span>
        <span className="font-semibold tabular-nums text-ink-secondary">
          {formatThb(used)} / {formatThb(limit)}{' '}
          <span className={isFull ? 'text-emerald-dark' : 'text-brand'}>
            ({isFull ? 'เต็มสิทธิ์' : `เหลือ ${formatThb(remaining)}`})
          </span>
        </span>
      </div>
      <div
        className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-border-subtle"
        role="progressbar"
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isFull ? 'bg-emerald-brand' : 'bg-gradient-to-r from-brand to-accent'
          }`}
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
      {note && <p className="mt-1 text-xs text-ink-muted">{note}</p>}
    </div>
  );
}

export function DeductionSection({ input, result, onChange }: DeductionSectionProps) {
  const [openGroups, setOpenGroups] = useState<Record<GroupKey, boolean>>({
    family: true,
    protection: true,
    retirement: true,
    esg_green: true,
    donation: false,
  });

  const d = input.deductions;
  const bd = result.deductions;

  const toggleGroup = (key: GroupKey) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setField = <K extends keyof DeductionInput>(key: K, value: DeductionInput[K]) => {
    onChange((prev) => ({
      ...prev,
      deductions: {
        ...prev.deductions,
        [key]: value,
      },
    }));
  };

  const ssoMonthsWorked = input.ssoMonthsWorked ?? 12;
  const monthlySalaryForSso =
    input.incomeMode === 'monthly' ? input.monthlySalary : input.annual40_1 / 12;
  const suggestedSso = suggestSsoAnnualByMonths(monthlySalaryForSso, ssoMonthsWorked);

  const ltfSwitched2568 = input.ltfSwitched2568 ?? 0;
  const suggestedEsgxFromLtf = calculateEsgxAnnualFromLtf(ltfSwitched2568);

  const capByCategory = (cat: string) => result.capProgress.filter((c) => c.category === cat);

  return (
    <section className="fintech-card p-5 sm:p-6" aria-labelledby="deduction-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="deduction-heading" className="text-xl font-bold text-ink">
            ค่าลดหย่อนภาษี ปี 2569
          </h2>
          <p className="text-sm text-ink-secondary">
            คำนวณตามเพดานกฎหมายและแสดงแถบสิทธิ์คงเหลือแบบเรียลไทม์
          </p>
        </div>
        <div className="rounded-xl border border-emerald-border bg-emerald-soft px-3.5 py-2 text-right">
          <p className="text-xs font-medium text-emerald-dark">รวมค่าลดหย่อนที่ใช้สิทธิ์ได้</p>
          <p className="text-xl font-bold text-emerald-dark tabular-nums">
            {formatThb(bd.totalDeductions)}
          </p>
        </div>
      </div>

      {/* Live Overall Cap Bars Snapshot */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {result.capProgress
          .filter((item) =>
            ['sso', 'life-health', 'retirement', 'thai-esg-new'].includes(item.id),
          )
          .map((item) => (
            <CapProgressBar key={item.id} {...item} />
          ))}
      </div>

      <div className="mt-5 space-y-3">
        {/* 1. Family & Personal */}
        <div className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
          <button
            type="button"
            onClick={() => toggleGroup('family')}
            aria-expanded={openGroups.family}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-surface-muted/50"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink">1. ส่วนตัวและครอบครัว</h3>
                <p className="text-sm text-ink-muted">ส่วนตัว 60,000 บาท (รวมให้อัตโนมัติ)</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-brand tabular-nums">
                {formatThb(bd.familyTotal)}
              </span>
              <ChevronDown
                className={`h-5 w-5 text-ink-muted transition-transform ${
                  openGroups.family ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {openGroups.family && (
            <div className="space-y-4 border-t border-border-subtle p-4">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-surface-muted/40 px-4 py-3">
                <div>
                  <span className="block text-[15px] font-semibold text-ink">
                    คู่สมรสจดทะเบียน (ไม่มีเงินได้)
                  </span>
                  <span className="text-sm text-ink-muted">ลดหย่อนได้ 60,000 บาท</span>
                </div>
                <input
                  type="checkbox"
                  checked={d.hasSpouse}
                  onChange={(e) => setField('hasSpouse', e.target.checked)}
                  className="h-5 w-5 rounded border-border-strong text-brand accent-brand"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ded-child-1"
                    className="mb-1 block text-[15px] font-semibold text-ink"
                  >
                    บุตรคนที่ 1 / เกิดก่อนปี 2561 (คน)
                  </label>
                  <input
                    id="ded-child-1"
                    type="number"
                    min={0}
                    max={20}
                    value={d.childFirstCount}
                    onChange={(e) =>
                      setField('childFirstCount', safeNonNegativeInt(e.target.value, 20))
                    }
                    className="w-full rounded-xl border border-border-subtle px-3.5 py-2.5 text-base font-semibold tabular-nums focus:border-brand focus:outline-none"
                  />
                  <p className="mt-1 text-sm text-ink-muted">คนละ 30,000 บาท</p>
                </div>

                <div>
                  <label
                    htmlFor="ded-child-2"
                    className="mb-1 block text-[15px] font-semibold text-ink"
                  >
                    บุตรคนที่ 2 ขึ้นไป (เกิดตั้งแต่ 2561)
                  </label>
                  <input
                    id="ded-child-2"
                    type="number"
                    min={0}
                    max={20}
                    value={d.childSecondPlusCount}
                    onChange={(e) =>
                      setField('childSecondPlusCount', safeNonNegativeInt(e.target.value, 20))
                    }
                    className="w-full rounded-xl border border-border-subtle px-3.5 py-2.5 text-base font-semibold tabular-nums focus:border-brand focus:outline-none"
                  />
                  <p className="mt-1 text-sm text-ink-muted">คนละ 60,000 บาท</p>
                </div>

                <div>
                  <label
                    htmlFor="ded-parents"
                    className="mb-1 block text-[15px] font-semibold text-ink"
                  >
                    อุปการะบิดามารดา อายุ 60 ปีขึ้นไป (คน)
                  </label>
                  <input
                    id="ded-parents"
                    type="number"
                    min={0}
                    max={TAX_CAPS_2569.parentMaxCount}
                    value={d.parentCount}
                    onChange={(e) =>
                      setField(
                        'parentCount',
                        safeNonNegativeInt(e.target.value, TAX_CAPS_2569.parentMaxCount),
                      )
                    }
                    className="w-full rounded-xl border border-border-subtle px-3.5 py-2.5 text-base font-semibold tabular-nums focus:border-brand focus:outline-none"
                  />
                  <p className="mt-1 text-sm text-ink-muted">คนละ 30,000 บาท สูงสุด 4 คน</p>
                </div>

                <div>
                  <label
                    htmlFor="ded-disabled"
                    className="mb-1 block text-[15px] font-semibold text-ink"
                  >
                    อุปการะคนพิการ / ทุพพลภาพ (คน)
                  </label>
                  <input
                    id="ded-disabled"
                    type="number"
                    min={0}
                    max={10}
                    value={d.disabledCareCount}
                    onChange={(e) =>
                      setField('disabledCareCount', safeNonNegativeInt(e.target.value, 10))
                    }
                    className="w-full rounded-xl border border-border-subtle px-3.5 py-2.5 text-base font-semibold tabular-nums focus:border-brand focus:outline-none"
                  />
                  <p className="mt-1 text-sm text-ink-muted">คนละ 60,000 บาท</p>
                </div>
              </div>

              <MoneyField
                id="ded-maternity"
                label="ค่าฝากครรภ์และคลอดบุตร"
                value={d.maternity}
                maxHint="สูงสุด 60,000 บาท/ครรภ์"
                onValueChange={(val) => setField('maternity', val)}
              />
            </div>
          )}
        </div>

        {/* 2. Social Security & Insurance */}
        <div className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
          <button
            type="button"
            onClick={() => toggleGroup('protection')}
            aria-expanded={openGroups.protection}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-surface-muted/50"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent-hover">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink">
                  2. ประกันสังคม 2569 และประกันชีวิต/สุขภาพ
                </h3>
                <p className="text-sm text-ink-muted">ประกันสังคมสูงสุด 10,500 • ชีวิต+สุขภาพ 100,000</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-accent-hover tabular-nums">
                {formatThb(bd.sso + bd.lifeHealthTotal + bd.parentHealth)}
              </span>
              <ChevronDown
                className={`h-5 w-5 text-ink-muted transition-transform ${
                  openGroups.protection ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {openGroups.protection && (
            <div className="space-y-4 border-t border-border-subtle p-4">
              <MoneyField
                id="ded-sso"
                label="ประกันสังคม (อัปเดตปี 2569)"
                value={d.sso}
                maxHint="สูงสุด 10,500 บาท"
                helper="ปี 2569 เพดานค่าจ้าง ม.33 ปรับเป็น 17,500 บาท/ด. (875 บาท/ด. หรือ 10,500 บาท/ปี) • ม.39 สูงสุด 5,184 บาท"
                onValueChange={(val) => setField('sso', val)}
                actionButton={
                  <div className="flex shrink-0 items-center gap-1.5">
                    <select
                      id="ded-sso-months"
                      aria-label="จำนวนเดือนที่ทำงานในปี 2569"
                      value={ssoMonthsWorked}
                      onChange={(e) => {
                        const months = Math.min(12, Math.max(1, Number(e.target.value) || 12));
                        onChange((prev) => ({ ...prev, ssoMonthsWorked: months }));
                      }}
                      className="rounded-xl border border-border-subtle bg-white px-2 py-2.5 text-sm font-semibold text-ink tabular-nums transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                        <option key={m} value={m}>
                          {m} ด.
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setField('sso', suggestedSso)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-brand-border bg-brand-soft px-3 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand hover:text-white"
                      title={`คำนวณประกันสังคม ${ssoMonthsWorked} เดือน = ${formatThb(suggestedSso)}`}
                    >
                      <Sparkles className="h-4 w-4" />
                      <span className="hidden sm:inline">คำนวณจากเงินเดือน</span>
                      <span className="sm:hidden">อัตโนมัติ</span>
                    </button>
                  </div>
                }
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MoneyField
                  id="ded-life"
                  label="ประกันชีวิตทั่วไป / สะสมทรัพย์"
                  value={d.life}
                  maxHint="สูงสุด 100,000 บาท"
                  onValueChange={(val) => setField('life', val)}
                />
                <MoneyField
                  id="ded-health"
                  label="ประกันสุขภาพตนเอง"
                  value={d.health}
                  maxHint="สูงสุด 25,000 บาท"
                  helper="รวมกับประกันชีวิตต้องไม่เกิน 100,000 บาท"
                  onValueChange={(val) => setField('health', val)}
                />
              </div>

              <MoneyField
                id="ded-parent-health"
                label="ประกันสุขภาพบิดามารดา"
                value={d.parentHealth}
                maxHint="สูงสุด 15,000 บาท"
                helper="บิดามารดาต้องมีเงินได้พึงประเมินไม่เกิน 30,000 บาทต่อปี"
                onValueChange={(val) => setField('parentHealth', val)}
              />

              {bd.annuityToLifeGap > 0 && (
                <div className="flex items-start gap-2 rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5 text-sm text-ink">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <p>
                    ระบบนำเบี้ยประกันบำนาญจำนวน{' '}
                    <strong className="font-bold text-brand tabular-nums">
                      {formatThb(bd.annuityToLifeGap)}
                    </strong>{' '}
                    ไปเติมเต็มช่องว่างประกันชีวิต+สุขภาพ 100,000 บาทให้อัตโนมัติก่อนเข้าวงเงินเกษียณ
                  </p>
                </div>
              )}

              <div className="space-y-2">
                {capByCategory('protection').map((item) => (
                  <CapProgressBar key={item.id} {...item} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Retirement (500,000 combined cap) */}
        <div className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
          <button
            type="button"
            onClick={() => toggleGroup('retirement')}
            aria-expanded={openGroups.retirement}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-surface-muted/50"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-soft text-emerald-dark">
                <PiggyBank className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink">
                  3. กองทุนเพื่อการเกษียณ (เพดานรวม 500,000)
                </h3>
                <p className="text-sm text-ink-muted">PVD / กบข. / RMF / ประกันบำนาญ / กอช.</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-emerald-dark tabular-nums">
                {formatThb(bd.retirementTotal)}
              </span>
              <ChevronDown
                className={`h-5 w-5 text-ink-muted transition-transform ${
                  openGroups.retirement ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {openGroups.retirement && (
            <div className="space-y-4 border-t border-border-subtle p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MoneyField
                  id="ded-pvd"
                  label="PVD (กองทุนสำรองเลี้ยงชีพ)"
                  value={d.pvd}
                  maxHint={`15% ของ 40(1) = ${formatThb(bd.pvdCap)}`}
                  onValueChange={(val) => setField('pvd', val)}
                />
                <MoneyField
                  id="ded-gpf"
                  label="GPF (กบข. / สงเคราะห์ครู)"
                  value={d.gpf}
                  maxHint={`30% ของ 40(1) = ${formatThb(bd.gpfCap)}`}
                  onValueChange={(val) => setField('gpf', val)}
                />
                <MoneyField
                  id="ded-rmf"
                  label="RMF (กองทุนรวมเพื่อการเลี้ยงชีพ)"
                  value={d.rmf}
                  maxHint={`30% เงินได้ = ${formatThb(bd.rmfCap)}`}
                  onValueChange={(val) => setField('rmf', val)}
                />
                <MoneyField
                  id="ded-annuity"
                  label="ประกันชีวิตแบบบำนาญ"
                  value={d.annuity}
                  maxHint={`15% สูงสุด 200k = ${formatThb(bd.annuityRemCap)}`}
                  helper="ส่วนที่เกินช่องว่าง 100,000 ของประกันชีวิต+สุขภาพ จะนำมารวมในเพดานเกษียณ 500,000"
                  onValueChange={(val) => setField('annuity', val)}
                />
              </div>
              <MoneyField
                id="ded-nsf"
                label="กอช. (กองทุนการออมแห่งชาติ)"
                value={d.nsf}
                maxHint="สูงสุด 30,000 บาท"
                onValueChange={(val) => setField('nsf', val)}
              />
              {capByCategory('retirement').map((item) => (
                <CapProgressBar key={item.id} {...item} />
              ))}
            </div>
          )}
        </div>

        {/* 4. Thai ESG / ESGX + Solar Rooftop + Home Interest */}
        <div className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
          <button
            type="button"
            onClick={() => toggleGroup('esg_green')}
            aria-expanded={openGroups.esg_green}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-surface-muted/50"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-soft text-emerald-dark">
                <Leaf className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink">
                  4. ลงทุนรักษ์โลก (Thai ESG/ESGX) • โซลาร์รูฟท็อป • บ้าน
                </h3>
                <p className="text-sm text-ink-muted">แยกวงเงินจากกลุ่มเกษียณ 500,000 บาท</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-emerald-dark tabular-nums">
                {formatThb(bd.esgTotal + bd.solar + bd.homeInterest)}
              </span>
              <ChevronDown
                className={`h-5 w-5 text-ink-muted transition-transform ${
                  openGroups.esg_green ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {openGroups.esg_green && (
            <div className="space-y-4 border-t border-border-subtle p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MoneyField
                  id="ded-thai-esg-new"
                  label="Thai ESG / Thai ESGX (ซื้อใหม่ปี 2569)"
                  value={d.thaiEsgNew}
                  maxHint={`30% สูงสุด 300k = ${formatThb(bd.thaiEsgNewCap)}`}
                  helper="แยกวงเงินจากกลุ่มเกษียณ 500,000 บาท"
                  onValueChange={(val) => setField('thaiEsgNew', val)}
                />
                <MoneyField
                  id="ded-thai-esgx-switch"
                  label="Thai ESGX (สับเปลี่ยน LTF ปี 2568)"
                  value={d.thaiEsgxSwitch}
                  maxHint="สูงสุด 50,000 บาท/ปี"
                  helper="เฉพาะหน่วยลงทุน LTF ที่สับเปลี่ยนไว้ในปี 2568 เท่านั้น (ทยอยลดหย่อนปี 2569–2572)"
                  onValueChange={(val) => setField('thaiEsgxSwitch', val)}
                />
              </div>

              <div className="rounded-xl border border-emerald-border bg-emerald-soft/40 p-3.5">
                <MoneyField
                  id="ded-ltf-switched-2568"
                  label="ตัวช่วยคำนวณ: ยอดสับเปลี่ยน LTF ในปี 2568"
                  value={ltfSwitched2568}
                  maxHint={`สิทธิ์ปี 2569 = ${formatThb(suggestedEsgxFromLtf)}`}
                  helper="สูตร: min(50,000, max(0, ยอดสับเปลี่ยน - 300,000) / 4) สำหรับทยอยลดหย่อนปี 2569–2572"
                  onValueChange={(val) =>
                    onChange((prev) => ({ ...prev, ltfSwitched2568: val }))
                  }
                  actionButton={
                    <button
                      type="button"
                      onClick={() => setField('thaiEsgxSwitch', suggestedEsgxFromLtf)}
                      disabled={suggestedEsgxFromLtf <= 0}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-emerald-border bg-white px-3 py-2.5 text-sm font-semibold text-emerald-dark transition hover:bg-emerald-brand hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>ใช้ค่านี้</span>
                    </button>
                  }
                />
              </div>

              <div className="rounded-xl border border-border-subtle bg-surface-muted/35 p-4 space-y-3">
                <div>
                  <label
                    htmlFor="ded-solar-eligibility"
                    className="mb-1.5 block text-[15px] font-bold text-ink"
                  >
                    สิทธิ Solar Rooftop ปี 2569
                  </label>
                  <select
                    id="ded-solar-eligibility"
                    value={d.solarEligibility ?? 'eligible'}
                    onChange={(e) =>
                      setField('solarEligibility', e.target.value as SolarEligibility)
                    }
                    className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-[15px] font-semibold text-ink transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  >
                    <option value="eligible">
                      เข้าเงื่อนไขลดหย่อนภาษี (ไม่รับเงินอุดหนุน)
                    </option>
                    <option value="subsidy">
                      รับสิทธิเงินอุดหนุนโซลาร์ภาคประชาชน
                    </option>
                    <option value="ineligible">
                      ยังไม่เข้าเงื่อนไข (ยังไม่เชื่อม On-Grid / ไม่มี e-Tax Invoice)
                    </option>
                  </select>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                    เลือกสถานะก่อนกรอกยอด ระบบนับสิทธิเฉพาะกรณีไม่รับเงินอุดหนุน มี e-Tax Invoice เต็มรูป และเชื่อมต่อ On-Grid สำเร็จในปี 2569 ตามเงื่อนไข ใช้สิทธิครั้งเดียว{' '}
                    <a
                      href="https://www.rd.go.th/fileadmin/tax_pdf/pit/2569/Ins94_160669.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-brand underline decoration-brand/50 underline-offset-2 hover:text-brand-hover"
                    >
                      ตรวจเงื่อนไขโครงการโซลาร์ภาคประชาชน
                    </a>
                  </p>
                </div>

                <div>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
                    <label htmlFor="ded-solar" className="text-[15px] font-semibold text-ink">
                      ค่าติดตั้งที่เข้าเกณฑ์ Solar Rooftop
                    </label>
                    <span className="text-sm font-medium text-ink-muted tabular-nums">
                      สูงสุด 200,000 บาท
                    </span>
                  </div>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                      ฿
                    </span>
                    <CurrencyInput
                      id="ded-solar"
                      value={d.solar}
                      placeholder="0.00"
                      onValueChange={(val) => setField('solar', val)}
                      className={`w-full rounded-xl border border-border-subtle py-2.5 pl-9 pr-3.5 text-base font-semibold tabular-nums transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 ${
                        (d.solarEligibility ?? 'eligible') === 'eligible'
                          ? 'bg-white text-ink'
                          : 'bg-surface-muted/80 text-ink-muted'
                      }`}
                    />
                  </div>
                  {(d.solarEligibility ?? 'eligible') === 'subsidy' && (
                    <p className="mt-1 text-sm text-ink-secondary">
                      ใช้เงินอุดหนุนโซลาร์ภาคประชาชน — ไม่ใช้สิทธิยกเว้นภาษีซ้ำ
                    </p>
                  )}
                  {(d.solarEligibility ?? 'eligible') === 'ineligible' && (
                    <p className="mt-1 text-sm text-ink-secondary">
                      ยังไม่เข้าเงื่อนไข — ยังไม่นำยอดนี้มาหักลดหย่อนปีภาษี 2569
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm font-bold text-ink tabular-nums">
                  ยอดที่นำมาหักจริง: {formatThbSmart(bd.solar)}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <MoneyField
                  id="ded-home-interest"
                  label="ดอกเบี้ยกู้ยืมเพื่อที่อยู่อาศัย"
                  value={d.homeInterest}
                  maxHint="สูงสุด 100,000 บาท"
                  helper="ตามจริงตามใบรับรองดอกเบี้ยจากธนาคาร"
                  onValueChange={(val) => setField('homeInterest', val)}
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {capByCategory('esg').map((item) => (
                  <CapProgressBar key={item.id} {...item} />
                ))}
                {capByCategory('green').map((item) => (
                  <CapProgressBar key={item.id} {...item} />
                ))}
              </div>
              <div className="flex items-center gap-2 text-sm text-ink-muted">
                <Home className="h-4 w-4 text-accent-hover" />
                <span>หากกู้ร่วมกับผู้อื่น ให้หารส่วนแบ่งดอกเบี้ยบ้านตามจำนวนผู้กู้ร่วม</span>
              </div>
            </div>
          )}
        </div>

        {/* 5. Donations */}
        <div className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
          <button
            type="button"
            onClick={() => toggleGroup('donation')}
            aria-expanded={openGroups.donation}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-surface-muted/50"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-soft text-amber-dark">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink">
                  5. เงินบริจาค (พรรคการเมือง & e-Donation)
                </h3>
                <p className="text-sm text-ink-muted">
                  บริจาค 2 เท่า / 1 เท่า (รวมไม่เกิน 10% หลังหักค่าลดหย่อนอื่น)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-amber-dark tabular-nums">
                {formatThb(bd.politicalDonation + bd.donationUsed)}
              </span>
              <ChevronDown
                className={`h-5 w-5 text-ink-muted transition-transform ${
                  openGroups.donation ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {openGroups.donation && (
            <div className="space-y-4 border-t border-border-subtle p-4">
              <MoneyField
                id="ded-political"
                label="บริจาคพรรคการเมือง"
                value={d.politicalDonation}
                maxHint="สูงสุด 10,000 บาท"
                helper="หักแยกก่อนคำนวณเพดาน 10% ของ e-Donation (ตั้งแต่ปลายปี 2569 ต้องผ่านระบบ e-Donation ของพรรค)"
                onValueChange={(val) => setField('politicalDonation', val)}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MoneyField
                  id="ded-donation-edu"
                  label="e-Donation การศึกษา / กีฬา / รพ.รัฐ (2 เท่า)"
                  value={d.donationEdu}
                  maxHint={`คิดเป็นสิทธิ์ ${formatThb(bd.donationEduWeighted)}`}
                  helper="ตั้งแต่ 1 ม.ค. 2569 ต้องบริจาคผ่านระบบ e-Donation เท่านั้น"
                  onValueChange={(val) => setField('donationEdu', val)}
                />
                <MoneyField
                  id="ded-donation-gen"
                  label="e-Donation ทั่วไป / วัด / มูลนิธิ (1 เท่า)"
                  value={d.donationGeneral}
                  maxHint={`คิดเป็นสิทธิ์ ${formatThb(bd.donationGeneralWeighted)}`}
                  helper="รวม e-Donation ทั้งหมดไม่เกิน 10% ของเงินได้หลังหักค่าลดหย่อนอื่น"
                  onValueChange={(val) => setField('donationGeneral', val)}
                />
              </div>

              <div className="space-y-2">
                {capByCategory('donation').map((item) => (
                  <CapProgressBar key={item.id} {...item} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

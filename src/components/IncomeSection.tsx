import { useState } from 'react';
import {
  Briefcase,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Globe,
  Info,
  Landmark,
  Percent,
  Plus,
  ReceiptText,
  Trash2,
  Users,
} from 'lucide-react';
import {
  EXTRA_INCOME_TYPE_MAP,
  EXTRA_INCOME_TYPES,
  LIBERAL_EXPENSE_RATES,
  RENTAL_EXPENSE_RATES,
} from '../constants/taxRules2569';
import type {
  ExpenseMode,
  ExtraIncomeType,
  IncomeEntryMode,
  IncomeStream,
  LiberalSubType,
  RentalSubType,
  SpouseFilingMode,
  TaxInput,
  TaxResult,
} from '../types/tax';
import { CurrencyInput } from './CurrencyInput';
import { formatThb } from '../utils/format';

interface IncomeSectionProps {
  input: TaxInput;
  result: TaxResult;
  onChange: (updater: (prev: TaxInput) => TaxInput) => void;
}

function makeStreamId(): string {
  return `stream-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

const DIVIDEND_RATE_OPTIONS = [
  { value: 0.2, label: '20% (อัตราปกติ)' },
  { value: 0.1, label: '10% (BOI / กิจการส่งเสริม)' },
  { value: 0.15, label: '15% (อัตราพิเศษ)' },
  { value: 0.25, label: '25% (อัตราเดิมบางบริษัท)' },
  { value: 0.3, label: '30% (อัตราเดิม 30%)' },
  { value: 0, label: '0% (ยกเว้นภาษี / เครดิตไม่ได้)' },
] as const;

const SPOUSE_MODE_OPTIONS: { value: SpouseFilingMode; label: string; hint: string }[] = [
  { value: 'separate', label: 'แยกยื่นทั้งหมด', hint: 'ต่างฝ่ายต่างยื่นแบบของตนเอง' },
  { value: 'joint_all', label: 'รวมยื่นทั้งหมด', hint: 'รวมรายได้ 40(1)–40(8) ยื่นด้วยกัน' },
  { value: 'joint_non_40_1', label: 'รวมเฉพาะรายได้อื่น', hint: 'แยก 40(1) และรวมรายได้ที่ไม่ใช่ 40(1)' },
];

export function IncomeSection({ input, result, onChange }: IncomeSectionProps) {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  const pnd94TaxPaid = input.pnd94TaxPaid ?? 0;
  const thaiDividendGross = input.thaiDividendGross ?? 0;
  const thaiDividendCorporateRate = input.thaiDividendCorporateRate ?? 0.2;
  const includeDividendInCalc = input.includeDividendInCalc ?? false;
  const foreignIncomeThb = input.foreignIncomeThb ?? 0;
  const foreignTaxPaidThb = input.foreignTaxPaidThb ?? 0;
  const spouseFilingMode: SpouseFilingMode = input.spouseFilingMode ?? 'separate';
  const spouse40_1 = input.spouse40_1 ?? 0;
  const spouseOther = input.spouseOther ?? 0;
  const spouseWht = input.spouseWht ?? 0;
  const spouseDeductions = input.spouseDeductions ?? 0;

  const activeAdvancedCount =
    (pnd94TaxPaid > 0 ? 1 : 0) +
    (thaiDividendGross > 0 ? 1 : 0) +
    (foreignIncomeThb > 0 || foreignTaxPaidThb > 0 ? 1 : 0) +
    (spouseFilingMode !== 'separate' || spouse40_1 > 0 || spouseOther > 0 ? 1 : 0);

  const handleModeSwitch = (nextMode: IncomeEntryMode) => {
    if (nextMode === input.incomeMode) return;
    onChange((prev) => {
      if (nextMode === 'annual') {
        const syncedAnnual = round2(Math.max(0, prev.monthlySalary) * 12 + Math.max(0, prev.bonus));
        return { ...prev, incomeMode: 'annual', annual40_1: syncedAnnual };
      }
      // Switch annual -> monthly: preserve previous monthly/bonus if annual was unchanged
      const prevCombined = round2(Math.max(0, prev.monthlySalary) * 12 + Math.max(0, prev.bonus));
      const currentAnnual = round2(Math.max(0, prev.annual40_1));
      if (Math.abs(currentAnnual - prevCombined) < 0.01) {
        return { ...prev, incomeMode: 'monthly' };
      }
      // If annual was edited, divide evenly by 12 and put remainder in bonus
      const syncedMonthly = Math.floor(currentAnnual / 12);
      const remainderBonus = round2(currentAnnual - syncedMonthly * 12);
      return { ...prev, incomeMode: 'monthly', monthlySalary: syncedMonthly, bonus: remainderBonus };
    });
  };

  const handleAddStream = (defaultType: ExtraIncomeType = '40_2') => {
    const meta = EXTRA_INCOME_TYPE_MAP[defaultType];
    const newStream: IncomeStream = {
      id: makeStreamId(),
      type: defaultType,
      label: meta.shortTitle,
      amount: 0,
      expenseMode: defaultType === '40_8' ? 'actual' : 'standard',
      actualExpense: 0,
      rentalSubType: defaultType === '40_5' ? 'building' : undefined,
      liberalSubType: defaultType === '40_6' ? 'other' : undefined,
    };
    onChange((prev) => ({
      ...prev,
      incomeStreams: [...prev.incomeStreams, newStream],
    }));
  };

  const handleUpdateStream = (id: string, patch: Partial<IncomeStream>) => {
    onChange((prev) => ({
      ...prev,
      incomeStreams: prev.incomeStreams.map((stream) => {
        if (stream.id !== id) return stream;
        const next: IncomeStream = { ...stream, ...patch };
        if (patch.type) {
          const meta = EXTRA_INCOME_TYPE_MAP[patch.type];
          if (!meta.supportsActual) next.expenseMode = 'standard';
          if (patch.type === '40_8' && stream.type !== '40_8') next.expenseMode = 'actual';
          if (patch.type === '40_5' && !next.rentalSubType) next.rentalSubType = 'building';
          if (patch.type === '40_6' && !next.liberalSubType) next.liberalSubType = 'other';
        }
        return next;
      }),
    }));
  };

  const handleRemoveStream = (id: string) => {
    onChange((prev) => ({
      ...prev,
      incomeStreams: prev.incomeStreams.filter((stream) => stream.id !== id),
    }));
  };

  const streamResultMap = new Map(result.streamResults.map((s) => [s.id, s]));

  return (
    <section className="fintech-card p-5 sm:p-6" aria-labelledby="income-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <h2 id="income-heading" className="text-xl font-bold text-ink">
              รายได้และภาษีหัก ณ ที่จ่าย
            </h2>
            <p className="text-sm text-ink-secondary">
              กรอกเงินเดือน โบนัส และรายได้เสริมเพื่อคำนวณอัตโนมัติ
            </p>
          </div>
        </div>

        {/* Monthly <-> Annual Toggle */}
        <div
          role="group"
          aria-label="รูปแบบการกรอกเงินเดือน"
          className="inline-flex rounded-xl bg-surface-muted p-1"
        >
          <button
            type="button"
            aria-pressed={input.incomeMode === 'monthly'}
            onClick={() => handleModeSwitch('monthly')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
              input.incomeMode === 'monthly'
                ? 'bg-white text-brand shadow-sm ring-1 ring-border-subtle'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            รายเดือน
          </button>
          <button
            type="button"
            aria-pressed={input.incomeMode === 'annual'}
            onClick={() => handleModeSwitch('annual')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
              input.incomeMode === 'annual'
                ? 'bg-white text-brand shadow-sm ring-1 ring-border-subtle'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            รายปี
          </button>
        </div>
      </div>

      {/* 40(1) Employment Income Inputs */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {input.incomeMode === 'monthly' ? (
          <>
            <div>
              <label
                htmlFor="input-monthly-salary"
                className="mb-1.5 block text-[15px] font-semibold text-ink"
              >
                เงินเดือนประจำ (บาท/เดือน)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                  ฿
                </span>
                <CurrencyInput
                  id="input-monthly-salary"
                  value={input.monthlySalary}
                  placeholder="0.00"
                  onValueChange={(val) =>
                    onChange((prev) => ({
                      ...prev,
                      monthlySalary: val,
                    }))
                  }
                  className="w-full rounded-xl border border-border-subtle bg-white py-3 pl-9 pr-4 text-lg font-semibold text-ink tabular-nums transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>
              <p className="mt-1 text-sm text-ink-muted tabular-nums">
                รวม 12 เดือน = {formatThb(input.monthlySalary * 12, 2)}
              </p>
            </div>

            <div>
              <label
                htmlFor="input-bonus"
                className="mb-1.5 block text-[15px] font-semibold text-ink"
              >
                โบนัสทั้งปี (บาท)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                  ฿
                </span>
                <CurrencyInput
                  id="input-bonus"
                  value={input.bonus}
                  placeholder="0.00"
                  onValueChange={(val) =>
                    onChange((prev) => ({
                      ...prev,
                      bonus: val,
                    }))
                  }
                  className="w-full rounded-xl border border-border-subtle bg-white py-3 pl-9 pr-4 text-lg font-semibold text-ink tabular-nums transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>
              <p className="mt-1 text-sm text-ink-muted tabular-nums">
                รวม 40(1) ทั้งปี = {formatThb(result.gross40_1, 2)}
              </p>
            </div>
          </>
        ) : (
          <div className="sm:col-span-2">
            <label
              htmlFor="input-annual-40-1"
              className="mb-1.5 block text-[15px] font-semibold text-ink"
            >
              เงินได้ 40(1) เงินเดือน + โบนัสรวมทั้งปี (บาท)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                ฿
              </span>
              <CurrencyInput
                id="input-annual-40-1"
                value={input.annual40_1}
                placeholder="0.00"
                onValueChange={(val) =>
                  onChange((prev) => ({
                    ...prev,
                    annual40_1: val,
                  }))
                }
                className="w-full rounded-xl border border-border-subtle bg-white py-3 pl-9 pr-4 text-lg font-semibold text-ink tabular-nums transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
            <p className="mt-1.5 text-sm text-ink-muted tabular-nums leading-relaxed">
              กรอกยอดรวมตามใบ 50 ทวิ • ถ้าแก้ยอดรายปีแล้วสลับกลับ จะแบ่ง 12 เดือนและใส่เศษในโบนัส • เฉลี่ยต่อเดือนประมาณ{' '}
              {formatThb(result.gross40_1 / 12, 2)}
            </p>
          </div>
        )}
      </div>

      {/* Combined 40(1)+40(2) Expense Info */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-soft/70 px-4 py-2.5 text-sm border border-brand-border/60">
        <div className="flex items-center gap-2 text-ink">
          <Info className="h-4 w-4 shrink-0 text-brand" />
          <span>หักค่าใช้จ่ายเหมา 40(1) + 40(2) (50% สูงสุด 100,000 บาท)</span>
        </div>
        <span className="font-bold text-brand tabular-nums">
          -{formatThb(result.combined40_1_2Expense)}
        </span>
      </div>

      {/* Dynamic Multi-Stream Extra Income Builder */}
      <div className="mt-6 border-t border-border-subtle pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[17px] font-bold text-ink">
              รายได้เสริม / รายได้อื่น ๆ (40(2) – 40(8))
            </h3>
            <p className="text-sm text-ink-secondary">
              เพิ่มได้หลายช่องทาง • หากมีรายการจะเปลี่ยนเป็นแบบ{' '}
              <strong className="text-accent-hover">ภ.ง.ด.90</strong> และตรวจวิธีที่ 2 (0.5%) ให้อัตโนมัติ
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleAddStream('40_2')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-soft px-3.5 py-2 text-sm font-semibold text-brand border border-brand-border transition hover:bg-brand hover:text-white"
            >
              <Plus className="h-4 w-4" />
              เพิ่มรายได้เสริม
            </button>
          </div>
        </div>

        {input.incomeStreams.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border-strong bg-surface-muted/60 px-4 py-6 text-center">
            <p className="text-[15px] font-medium text-ink-secondary">
              ยังไม่มีรายได้เสริม — ตอนนี้คำนวณเฉพาะเงินเดือน 40(1) (แบบ ภ.ง.ด.91)
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {(['40_2', '40_5', '40_8'] as ExtraIncomeType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleAddStream(type)}
                  className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-white px-3 py-1.5 text-sm font-medium text-ink-secondary transition hover:border-brand-border hover:text-brand"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {EXTRA_INCOME_TYPE_MAP[type].shortTitle}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {input.incomeStreams.map((stream, index) => {
              const meta = EXTRA_INCOME_TYPE_MAP[stream.type];
              const calc = streamResultMap.get(stream.id);
              return (
                <div
                  key={stream.id}
                  data-testid={`income-stream-card-${index}`}
                  className="rounded-2xl border border-border-subtle bg-surface-muted/40 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-lg bg-accent-soft px-2.5 py-0.5 text-sm font-bold text-accent-hover border border-accent-border">
                        {meta.code}
                      </span>
                      <span className="text-sm font-medium text-ink-secondary">
                        รายการที่ {index + 1}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveStream(stream.id)}
                      aria-label={`ลบรายได้เสริมรายการที่ ${index + 1}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-medium text-danger transition hover:bg-danger-soft"
                    >
                      <Trash2 className="h-4 w-4" />
                      ลบ
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label
                        htmlFor={`stream-type-${stream.id}`}
                        className="mb-1 block text-sm font-medium text-ink-secondary"
                      >
                        ประเภทเงินได้
                      </label>
                      <select
                        id={`stream-type-${stream.id}`}
                        value={stream.type}
                        onChange={(e) =>
                          handleUpdateStream(stream.id, {
                            type: e.target.value as ExtraIncomeType,
                          })
                        }
                        className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2.5 text-[15px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                      >
                        {EXTRA_INCOME_TYPES.map((opt) => (
                          <option key={opt.type} value={opt.type}>
                            {opt.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor={`stream-label-${stream.id}`}
                        className="mb-1 block text-sm font-medium text-ink-secondary"
                      >
                        ชื่อรายการ (ไม่บังคับ)
                      </label>
                      <input
                        id={`stream-label-${stream.id}`}
                        type="text"
                        value={stream.label}
                        placeholder="เช่น งานออกแบบ / ค่าเช่าคอนโด"
                        onChange={(e) =>
                          handleUpdateStream(stream.id, { label: e.target.value })
                        }
                        className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2.5 text-[15px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`stream-amount-${stream.id}`}
                        className="mb-1 block text-sm font-medium text-ink-secondary"
                      >
                        รายได้ต่อปี (บาท)
                      </label>
                      <CurrencyInput
                        id={`stream-amount-${stream.id}`}
                        value={stream.amount}
                        placeholder="0.00"
                        onValueChange={(val) =>
                          handleUpdateStream(stream.id, {
                            amount: val,
                          })
                        }
                        className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2.5 text-[15px] font-semibold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                      />
                    </div>
                  </div>

                  {/* Subtypes & Standard vs Actual Expense */}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {stream.type === '40_5' && (
                      <div className="min-w-[210px] flex-1">
                        <label
                          htmlFor={`stream-rental-${stream.id}`}
                          className="mb-1 block text-sm font-medium text-ink-secondary"
                        >
                          ประเภททรัพย์สินให้เช่า
                        </label>
                        <select
                          id={`stream-rental-${stream.id}`}
                          value={stream.rentalSubType ?? 'building'}
                          onChange={(e) =>
                            handleUpdateStream(stream.id, {
                              rentalSubType: e.target.value as RentalSubType,
                            })
                          }
                          className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                        >
                          {Object.entries(RENTAL_EXPENSE_RATES).map(([key, info]) => (
                            <option key={key} value={key}>
                              {info.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {stream.type === '40_6' && (
                      <div className="min-w-[220px] flex-1">
                        <label
                          htmlFor={`stream-liberal-${stream.id}`}
                          className="mb-1 block text-sm font-medium text-ink-secondary"
                        >
                          สาขาวิชาชีพอิสระ
                        </label>
                        <select
                          id={`stream-liberal-${stream.id}`}
                          value={stream.liberalSubType ?? 'other'}
                          onChange={(e) =>
                            handleUpdateStream(stream.id, {
                              liberalSubType: e.target.value as LiberalSubType,
                            })
                          }
                          className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                        >
                          {Object.entries(LIBERAL_EXPENSE_RATES).map(([key, info]) => (
                            <option key={key} value={key}>
                              {info.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {meta.supportsActual && (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-lg bg-white p-0.5 border border-border-subtle">
                          {(['standard', 'actual'] as ExpenseMode[]).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              aria-pressed={stream.expenseMode === mode}
                              onClick={() =>
                                handleUpdateStream(stream.id, { expenseMode: mode })
                              }
                              className={`rounded-md px-2.5 py-1 text-sm font-medium transition ${
                                stream.expenseMode === mode
                                  ? 'bg-brand text-white'
                                  : 'text-ink-secondary hover:text-ink'
                              }`}
                            >
                              {mode === 'standard' ? 'หักเหมา' : 'ตามจริง'}
                            </button>
                          ))}
                        </div>
                        {stream.expenseMode === 'actual' && (
                          <CurrencyInput
                            aria-label={`ค่าใช้จ่ายตามจริงรายการที่ ${index + 1}`}
                            value={stream.actualExpense}
                            placeholder="ค่าใช้จ่ายจริง"
                            onValueChange={(val) =>
                              handleUpdateStream(stream.id, {
                                actualExpense: val,
                              })
                            }
                            className="w-40 rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-sm font-semibold tabular-nums focus:border-brand focus:outline-none"
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {calc && (
                    <p className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
                      <span>{calc.expenseNote}</span>
                      {!calc.includedInCombined40_1_2 && (
                        <span className="font-semibold text-ink-secondary tabular-nums">
                          หักค่าใช้จ่าย {formatThb(calc.expense)} • คงเหลือ{' '}
                          {formatThb(calc.netAfterExpense)}
                        </span>
                      )}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Withholding Tax (50 ทวิ) */}
      <div className="mt-6 rounded-2xl border border-emerald-border bg-emerald-soft/60 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ReceiptText className="mt-0.5 h-5 w-5 shrink-0 text-emerald-dark" />
            <div>
              <label
                htmlFor="input-wht"
                className="block text-[15px] font-bold text-ink"
              >
                ภาษีหัก ณ ที่จ่ายแล้วทั้งปี (ใบ 50 ทวิ)
              </label>
              <p className="text-sm text-ink-secondary">
                รวมภาษีที่นายจ้างหรือผู้ว่าจ้างหักไว้ล่วงหน้าตลอดปี 2569 เพื่อคำนวณเงินคืน / จ่ายเพิ่ม
              </p>
            </div>
          </div>
          <div className="relative w-full shrink-0 sm:w-52">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
              ฿
            </span>
            <CurrencyInput
              id="input-wht"
              value={input.withholdingTax}
              placeholder="0.00"
              onValueChange={(val) =>
                onChange((prev) => ({
                  ...prev,
                  withholdingTax: val,
                }))
              }
              className="w-full rounded-xl border border-emerald-border bg-white py-2.5 pl-9 pr-4 text-lg font-bold text-ink tabular-nums focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
            />
          </div>
        </div>
      </div>

      {/* Collapsible Advanced Tax Items */}
      <div className="mt-5 rounded-2xl border border-border-subtle bg-surface-muted/40">
        <button
          type="button"
          aria-expanded={isAdvancedOpen}
          aria-controls="advanced-tax-panel"
          onClick={() => setIsAdvancedOpen((open) => !open)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-surface-muted/70 rounded-2xl"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Landmark className="h-5 w-5 shrink-0 text-brand" />
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-ink leading-snug">
                รายการภาษีขั้นสูง (ภ.ง.ด.94 / ปันผล §47 ทวิ / เงินได้ต่างประเทศ / คู่สมรส)
              </p>
              <p className="text-xs text-ink-secondary">
                เปิดกรอกเฉพาะกรณีมีภาษีครึ่งปี เครดิตเงินปันผล รายได้จากต่างประเทศ หรือเปรียบเทียบยื่นร่วมคู่สมรส
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {activeAdvancedCount > 0 && (
              <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-brand border border-brand-border tabular-nums">
                {activeAdvancedCount} รายการ
              </span>
            )}
            {isAdvancedOpen ? (
              <ChevronUp className="h-5 w-5 text-ink-secondary" />
            ) : (
              <ChevronDown className="h-5 w-5 text-ink-secondary" />
            )}
          </div>
        </button>

        {isAdvancedOpen && (
          <div
            id="advanced-tax-panel"
            className="space-y-4 border-t border-border-subtle p-4"
          >
            {/* 1. PND 94 Half-Year Tax Paid */}
            <div className="rounded-xl border border-border-subtle bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <label
                    htmlFor="input-pnd94"
                    className="block text-[15px] font-bold text-ink"
                  >
                    ภาษีครึ่งปีที่ชำระไว้แล้ว (ภ.ง.ด.94)
                  </label>
                  <p className="text-xs text-ink-secondary">
                    หักเป็นเครดิตออกจากภาษีทั้งปี ภ.ง.ด.90 (กรณีมีเงินได้ 40(5)–40(8) ช่วง ม.ค.–มิ.ย. 2569)
                  </p>
                </div>
                <div className="relative w-full shrink-0 sm:w-48">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                    ฿
                  </span>
                  <CurrencyInput
                    id="input-pnd94"
                    value={pnd94TaxPaid}
                    placeholder="0.00"
                    onValueChange={(val) =>
                      onChange((prev) => ({
                        ...prev,
                        pnd94TaxPaid: val,
                      }))
                    }
                    className="w-full rounded-xl border border-border-subtle bg-white py-2.5 pl-9 pr-3 text-base font-semibold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>
              </div>
            </div>

            {/* 2. Thai Dividend Tax Credit (§47 ทวิ) */}
            <div className="rounded-xl border border-border-subtle bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Percent className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <div>
                    <h4 className="text-[15px] font-bold text-ink">
                      เงินปันผลหุ้นไทย &amp; เครดิตภาษีเงินปันผล (มาตรา 47 ทวิ)
                    </h4>
                    <p className="text-xs text-ink-secondary">
                      เลือกนำมารวมคำนวณหากฐานภาษีต่ำกว่าอัตราภาษีนิติบุคคล เพื่อขอคืนเครดิตส่วนต่างได้
                    </p>
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-surface-muted/60 px-3 py-1.5 text-sm font-semibold text-ink">
                  <input
                    id="toggle-include-dividend"
                    type="checkbox"
                    checked={includeDividendInCalc}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        includeDividendInCalc: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-border-strong text-brand focus:ring-brand"
                  />
                  <span>นำมารวมคำนวณภาษี</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="input-dividend-gross"
                    className="mb-1 block text-sm font-medium text-ink-secondary"
                  >
                    เงินปันผลก่อนหักภาษี ณ ที่จ่าย (บาท)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                      ฿
                    </span>
                    <CurrencyInput
                      id="input-dividend-gross"
                      value={thaiDividendGross}
                      placeholder="0.00"
                      onValueChange={(val) =>
                        onChange((prev) => ({
                          ...prev,
                          thaiDividendGross: val,
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white py-2.5 pl-9 pr-3 text-base font-semibold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="select-dividend-rate"
                    className="mb-1 block text-sm font-medium text-ink-secondary"
                  >
                    อัตราภาษีนิติบุคคลที่บริษัทจ่าย
                  </label>
                  <select
                    id="select-dividend-rate"
                    value={String(thaiDividendCorporateRate)}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        thaiDividendCorporateRate: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2.5 text-[15px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  >
                    {DIVIDEND_RATE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={String(opt.value)}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {thaiDividendGross > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-soft/60 px-3 py-2 text-xs text-ink">
                  <span>
                    เครดิตภาษี §47 ทวิ ประมาณการ:{' '}
                    <strong className="font-bold text-brand tabular-nums">
                      {formatThb(result.dividendTaxCreditPotential, 2)}
                    </strong>
                  </span>
                  <span className="text-ink-secondary tabular-nums">
                    {includeDividendInCalc
                      ? `รวมเข้า 40(4) แล้ว: ${formatThb(result.dividendGrossUp, 2)}`
                      : 'ยังไม่ได้นำมารวมคำนวณ (ถือเป็น Final Tax 10%)'}
                  </span>
                </div>
              )}
            </div>

            {/* 3. Foreign Income & DTA Tax Credit */}
            <div className="rounded-xl border border-border-subtle bg-white p-4 space-y-3">
              <div className="flex items-start gap-2">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <div>
                  <h4 className="text-[15px] font-bold text-ink">
                    เงินได้จากต่างประเทศ &amp; เครดิตภาษีต่างประเทศ (DTA)
                  </h4>
                  <p className="text-xs text-ink-secondary">
                    เงินได้ต่างประเทศที่นำเข้ามาในไทยในปี 2569 (รวมคำนวณเป็นเงินได้นอกจาก 40(1) และคำนวณเครดิตตามสัดส่วนภาษี)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="input-foreign-income"
                    className="mb-1 block text-sm font-medium text-ink-secondary"
                  >
                    เงินได้ต่างประเทศที่นำเข้าไทยปี 2569 (บาท)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                      ฿
                    </span>
                    <CurrencyInput
                      id="input-foreign-income"
                      value={foreignIncomeThb}
                      placeholder="0.00"
                      onValueChange={(val) =>
                        onChange((prev) => ({
                          ...prev,
                          foreignIncomeThb: val,
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white py-2.5 pl-9 pr-3 text-base font-semibold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="input-foreign-tax-paid"
                    className="mb-1 block text-sm font-medium text-ink-secondary"
                  >
                    ภาษีที่จ่ายในต่างประเทศแล้ว (บาท)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                      ฿
                    </span>
                    <CurrencyInput
                      id="input-foreign-tax-paid"
                      value={foreignTaxPaidThb}
                      placeholder="0.00"
                      onValueChange={(val) =>
                        onChange((prev) => ({
                          ...prev,
                          foreignTaxPaidThb: val,
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white py-2.5 pl-9 pr-3 text-base font-semibold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>
                </div>
              </div>

              {foreignIncomeThb > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-soft/60 px-3 py-2 text-xs text-ink">
                  <span>
                    เครดิตภาษีต่างประเทศที่ใช้ได้:{' '}
                    <strong className="font-bold text-brand tabular-nums">
                      {formatThb(result.foreignTaxCredit, 2)}
                    </strong>
                  </span>
                  <span className="text-ink-secondary tabular-nums">
                    เพดานภาษีไทยตามสัดส่วน: {formatThb(result.thaiTaxAttributableToForeignIncome, 2)}
                  </span>
                </div>
              )}
            </div>

            {/* 4. Spouse Filing Mode & Comparison */}
            <div className="rounded-xl border border-border-subtle bg-white p-4 space-y-3">
              <div className="flex items-start gap-2">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <div>
                  <h4 className="text-[15px] font-bold text-ink">
                    รูปแบบการยื่นภาษีคู่สมรส (เปรียบเทียบแยกยื่น vs รวมยื่น)
                  </h4>
                  <p className="text-xs text-ink-secondary">
                    ใช้ประมาณการภาษีรวมของทั้งคู่เพื่อหาวิธีที่ประหยัดภาษีที่สุด (กรณีจดทะเบียนสมรส)
                  </p>
                </div>
              </div>

              <div
                role="group"
                aria-label="รูปแบบการยื่นภาษีคู่สมรส"
                className="grid grid-cols-1 gap-2 sm:grid-cols-3"
              >
                {SPOUSE_MODE_OPTIONS.map((opt) => {
                  const active = spouseFilingMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          spouseFilingMode: opt.value,
                        }))
                      }
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        active
                          ? 'border-brand bg-brand-soft text-brand shadow-sm'
                          : 'border-border-subtle bg-white text-ink hover:border-brand-border'
                      }`}
                    >
                      <p className="text-sm font-bold">{opt.label}</p>
                      <p className="mt-0.5 text-xs text-ink-secondary">{opt.hint}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="input-spouse-40-1"
                    className="mb-1 block text-sm font-medium text-ink-secondary"
                  >
                    เงินได้ 40(1) คู่สมรสทั้งปี (บาท)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                      ฿
                    </span>
                    <CurrencyInput
                      id="input-spouse-40-1"
                      value={spouse40_1}
                      placeholder="0.00"
                      onValueChange={(val) =>
                        onChange((prev) => ({
                          ...prev,
                          spouse40_1: val,
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white py-2.5 pl-9 pr-3 text-base font-semibold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="input-spouse-other"
                    className="mb-1 block text-sm font-medium text-ink-secondary"
                  >
                    รายได้อื่นนอกจาก 40(1) คู่สมรส (บาท)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                      ฿
                    </span>
                    <CurrencyInput
                      id="input-spouse-other"
                      value={spouseOther}
                      placeholder="0.00"
                      onValueChange={(val) =>
                        onChange((prev) => ({
                          ...prev,
                          spouseOther: val,
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white py-2.5 pl-9 pr-3 text-base font-semibold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="input-spouse-wht"
                    className="mb-1 block text-sm font-medium text-ink-secondary"
                  >
                    ภาษีหัก ณ ที่จ่ายคู่สมรส (บาท)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                      ฿
                    </span>
                    <CurrencyInput
                      id="input-spouse-wht"
                      value={spouseWht}
                      placeholder="0.00"
                      onValueChange={(val) =>
                        onChange((prev) => ({
                          ...prev,
                          spouseWht: val,
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white py-2.5 pl-9 pr-3 text-base font-semibold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="input-spouse-deductions"
                    className="mb-1 block text-sm font-medium text-ink-secondary"
                  >
                    ค่าลดหย่อนคู่สมรส (บาท)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-ink-muted">
                      ฿
                    </span>
                    <CurrencyInput
                      id="input-spouse-deductions"
                      value={spouseDeductions}
                      placeholder="0.00"
                      onValueChange={(val) =>
                        onChange((prev) => ({
                          ...prev,
                          spouseDeductions: val,
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-white py-2.5 pl-9 pr-3 text-base font-semibold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>
                </div>
              </div>

              {result.jointComparison && (
                <div className="rounded-lg border border-brand-border bg-brand-soft/60 p-3 text-xs">
                  <p className="font-bold text-ink">
                    เปรียบเทียบภาษีรวมของทั้งคู่ (แนะนำ:{' '}
                    <span className="text-brand">
                      {result.jointComparison.recommendedMode === 'separate'
                        ? result.jointComparison.separate.label
                        : result.jointComparison.recommendedMode === 'joint_all'
                          ? result.jointComparison.jointAll.label
                          : result.jointComparison.jointNon40_1.label}
                    </span>
                    )
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {[
                      result.jointComparison.separate,
                      result.jointComparison.jointAll,
                      result.jointComparison.jointNon40_1,
                    ].map((opt) => (
                      <div
                        key={opt.mode}
                        className={`rounded-lg border px-2.5 py-2 ${
                          opt.recommended
                            ? 'border-brand bg-white font-semibold text-ink'
                            : 'border-border-subtle bg-white/70 text-ink-secondary'
                        }`}
                      >
                        <p className="truncate">{opt.label}</p>
                        <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                          {formatThb(opt.totalTax)}
                        </p>
                        {opt.savingsVsSeparate > 0 && (
                          <p className="text-[11px] font-semibold text-emerald-dark tabular-nums">
                            ประหยัด {formatThb(opt.savingsVsSeparate)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

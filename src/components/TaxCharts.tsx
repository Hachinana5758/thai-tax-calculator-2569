import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import type { TaxResult } from '../types/tax';
import { formatCompactThb, formatPercent, formatRate, formatThb } from '../utils/format';

interface TaxChartsProps {
  result: TaxResult;
}

const ALLOCATION_COLORS = {
  takeHome: '#10B981', // Mint Emerald
  deductions: '#0EA5E9', // Cobalt/Cyan
  expenses: '#6366F1', // Soft Indigo
  tax: '#F59E0B', // Warm Amber
};

export function TaxCharts({ result }: TaxChartsProps) {
  const allocationData = [
    {
      name: 'เงินเหลือสุทธิ',
      value: Math.max(0, result.netIncomeAfterTax),
      color: ALLOCATION_COLORS.takeHome,
    },
    {
      name: 'ภาษีทั้งปี',
      value: Math.max(0, result.taxPayable),
      color: ALLOCATION_COLORS.tax,
    },
    {
      name: 'ค่าใช้จ่าย',
      value: Math.max(0, result.totalExpense),
      color: ALLOCATION_COLORS.expenses,
    },
    {
      name: 'ค่าลดหย่อน',
      value: Math.max(0, result.deductions.totalDeductions),
      color: ALLOCATION_COLORS.deductions,
    },
  ].filter((item) => item.value > 0);

  // Show net income allocation against total gross cleanly (take home + tax) OR full structure
  const grossFlowData = [
    {
      name: 'เหลือสุทธิหลังภาษี',
      value: Math.max(0, result.netIncomeAfterTax),
      color: ALLOCATION_COLORS.takeHome,
    },
    {
      name: 'ภาษีที่ต้องจ่าย',
      value: Math.max(0, result.taxPayable),
      color: ALLOCATION_COLORS.tax,
    },
  ].filter((item) => item.value > 0);

  const chartData = grossFlowData.length > 0 ? grossFlowData : allocationData;

  const bracketChartData = result.brackets
    .filter((b) => b.index <= 5 || b.taxableInBand > 0 || b.isCurrent)
    .map((b) => ({
      name: formatRate(b.rate),
      label: b.label,
      tax: Math.round(b.tax),
      taxable: Math.round(b.taxableInBand),
      isCurrent: b.isCurrent,
      hasTax: b.tax > 0,
    }));

  const hasIncome = result.totalGross > 0;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {/* Donut Chart: Income vs Tax */}
      <section className="fintech-card min-w-0 overflow-hidden p-5 sm:p-6" aria-labelledby="chart-donut-heading">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-soft text-emerald-dark">
            <PieChartIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 id="chart-donut-heading" className="text-lg font-bold text-ink">
              สัดส่วนรายได้หลังหักภาษี
            </h3>
            <p className="text-sm text-ink-secondary">เปรียบเทียบภาษีกับเงินที่เหลือจริงทั้งปี</p>
          </div>
        </div>

        {!hasIncome ? (
          <div className="mt-6 flex h-56 items-center justify-center rounded-2xl bg-surface-muted/60 text-sm text-ink-muted">
            กรอกรายได้เพื่อแสดงกราฟสัดส่วนรายได้
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-4">
            <div className="relative h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={78}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatThb(Number(value ?? 0))}
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 8px 24px -8px rgba(15, 23, 42, 0.12)',
                      fontFamily: 'inherit',
                      fontSize: '14px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-medium text-ink-muted">อัตราภาษีเฉลี่ย</span>
                <span className="text-2xl font-bold text-ink tabular-nums">
                  {formatPercent(result.effectiveRate, 1)}
                </span>
              </div>
            </div>

            <div className="w-full min-w-0 space-y-2 text-sm">
              {chartData.map((entry) => {
                const pct =
                  result.totalGross > 0 ? entry.value / result.totalGross : 0;
                return (
                  <div
                    key={entry.name}
                    className="flex items-center justify-between gap-3 rounded-xl bg-surface-muted/60 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span className="truncate font-semibold text-ink">{entry.name}</span>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-bold text-ink">{formatThb(entry.value)}</p>
                      <p className="text-xs text-ink-muted">{formatPercent(pct, 1)} ของรายได้</p>
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border-strong px-3.5 py-2 text-ink-secondary">
                <span className="truncate">รวมค่าใช้จ่าย + ลดหย่อน</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatThb(result.totalExpense + result.deductions.totalDeductions)}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Bar Chart: Tax by Progressive Bracket */}
      <section className="fintech-card p-5 sm:p-6" aria-labelledby="chart-bar-heading">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h3 id="chart-bar-heading" className="text-lg font-bold text-ink">
              ภาษีแยกตามขั้นบันได (วิธีที่ 1)
            </h3>
            <p className="text-sm text-ink-secondary">
              แถบสีน้ำเงินเข้มคือฐานภาษีสูงสุดของคุณในปัจจุบัน
            </p>
          </div>
        </div>

        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={bracketChartData}
              margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#475569', fontSize: 13, fontWeight: 600 }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatCompactThb(Number(v))}
                tick={{ fill: '#64748B', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                cursor={{ fill: 'rgba(79, 70, 229, 0.06)' }}
                formatter={(value) => [formatThb(Number(value ?? 0)), 'ภาษีในช่วงนี้']}
                labelFormatter={(_, payload) => {
                  const row = payload?.[0]?.payload as { label?: string } | undefined;
                  return row?.label ? `ช่วงเงินได้ ${row.label}` : '';
                }}
                contentStyle={{
                  borderRadius: '14px',
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 8px 24px -8px rgba(15, 23, 42, 0.12)',
                  fontFamily: 'inherit',
                  fontSize: '14px',
                }}
              />
              <Bar dataKey="tax" radius={[8, 8, 0, 0]} maxBarSize={44}>
                {bracketChartData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={
                      entry.isCurrent
                        ? '#4F46E5'
                        : entry.hasTax
                          ? '#0EA5E9'
                          : '#E2E8F0'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}

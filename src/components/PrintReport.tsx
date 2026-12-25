import { FILING_DEADLINES_2569, TAX_YEAR_BE } from '../constants/taxRules2569';
import type { TaxInput, TaxResult } from '../types/tax';
import { formatPercent, formatRate, formatThb } from '../utils/format';

interface PrintReportProps {
  input: TaxInput;
  result: TaxResult;
}

export function PrintReport({ input, result }: PrintReportProps) {
  const d = result.deductions;

  const balanceLabel =
    result.balanceStatus === 'refund'
      ? 'คาดว่าจะได้รับเงินคืนภาษี'
      : result.balanceStatus === 'pay'
        ? 'ภาษีที่ต้องชำระเพิ่ม'
        : 'ภาษีพอดีกับที่หักไว้';

  return (
    <div className="print-only text-ink">
      <div className="border-b-2 border-brand pb-4">
        <h1 className="text-2xl font-bold">
          รายงานสรุปคำนวณภาษีเงินได้บุคคลธรรมดา ปีภาษี {TAX_YEAR_BE}
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          แบบแสดงรายการที่แนะนำ: <strong>{result.formType}</strong> • วิธีคำนวณที่เลือกใช้:{' '}
          <strong>{result.method2Applies ? 'วิธีที่ 2 (เหมา 0.5%)' : 'วิธีที่ 1 (อัตราก้าวหน้า)'}</strong>
        </p>
      </div>

      {/* KPI Summary */}
      <div className="mt-4 grid grid-cols-3 gap-3 border border-border-strong p-3 rounded-lg">
        <div>
          <p className="text-xs text-ink-muted">ภาษีที่ต้องชำระจริง</p>
          <p className="text-xl font-bold tabular-nums">{formatThb(result.taxPayable)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">หัก ณ ที่จ่ายแล้ว (50 ทวิ)</p>
          <p className="text-xl font-bold tabular-nums">{formatThb(result.withholdingTax)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">{balanceLabel}</p>
          <p className="text-xl font-bold tabular-nums">
            {result.balanceStatus === 'refund' ? '+' : ''}
            {formatThb(Math.abs(result.balance))}
          </p>
        </div>
      </div>

      {/* Income & Deductions Table */}
      <h2 className="mt-5 text-base font-bold">1. สรุปรายได้ ค่าใช้จ่าย และค่าลดหย่อน</h2>
      <table className="mt-2 w-full border-collapse border border-border-strong text-sm">
        <tbody>
          <tr className="border-b border-border-subtle">
            <td className="p-2">
              เงินได้ 40(1) เงินเดือนและโบนัส (
              {input.incomeMode === 'monthly' ? 'กรอกรายเดือน' : 'กรอกรายปี'})
            </td>
            <td className="p-2 text-right tabular-nums">{formatThb(result.gross40_1)}</td>
          </tr>
          {result.streamResults.map((s) => (
            <tr key={s.id} className="border-b border-border-subtle">
              <td className="p-2">
                {s.type.replace('_', '(') + ')'} {s.label || 'รายได้เสริม'}
              </td>
              <td className="p-2 text-right tabular-nums">{formatThb(s.amount)}</td>
            </tr>
          ))}
          <tr className="border-b border-border-strong bg-surface-muted font-bold">
            <td className="p-2">รวมเงินได้พึงประเมินทั้งหมด</td>
            <td className="p-2 text-right tabular-nums">{formatThb(result.totalGross)}</td>
          </tr>
          <tr className="border-b border-border-subtle">
            <td className="p-2">หักค่าใช้จ่ายรวม</td>
            <td className="p-2 text-right tabular-nums">-{formatThb(result.totalExpense)}</td>
          </tr>
          <tr className="border-b border-border-subtle">
            <td className="p-2">ลดหย่อนส่วนตัวและครอบครัว</td>
            <td className="p-2 text-right tabular-nums">-{formatThb(d.familyTotal)}</td>
          </tr>
          <tr className="border-b border-border-subtle">
            <td className="p-2">ประกันสังคม 2569 / ชีวิต+สุขภาพ / สุขภาพบิดามารดา</td>
            <td className="p-2 text-right tabular-nums">
              -{formatThb(d.sso + d.lifeHealthTotal + d.parentHealth)}
            </td>
          </tr>
          <tr className="border-b border-border-subtle">
            <td className="p-2">กลุ่มเกษียณรวม (PVD / GPF / RMF / บำนาญ / กอช.)</td>
            <td className="p-2 text-right tabular-nums">-{formatThb(d.retirementTotal)}</td>
          </tr>
          <tr className="border-b border-border-subtle">
            <td className="p-2">Thai ESG/ESGX (ซื้อใหม่ + สับเปลี่ยน) / โซลาร์ / ดอกเบี้ยบ้าน</td>
            <td className="p-2 text-right tabular-nums">
              -{formatThb(d.esgTotal + d.solar + d.homeInterest)}
            </td>
          </tr>
          <tr className="border-b border-border-subtle">
            <td className="p-2">บริจาคพรรคการเมือง + e-Donation</td>
            <td className="p-2 text-right tabular-nums">
              -{formatThb(d.politicalDonation + d.donationUsed)}
            </td>
          </tr>
          <tr className="border-b border-border-strong bg-surface-muted font-bold">
            <td className="p-2">เงินได้สุทธิ (ฐานคำนวณภาษี)</td>
            <td className="p-2 text-right tabular-nums">{formatThb(result.netIncome)}</td>
          </tr>
        </tbody>
      </table>

      {/* Brackets */}
      <h2 className="mt-5 text-base font-bold">
        2. ตารางคำนวณภาษีขั้นบันได (Effective Rate {formatPercent(result.effectiveRate, 2)})
      </h2>
      <table className="mt-2 w-full border-collapse border border-border-strong text-sm">
        <thead className="bg-surface-muted">
          <tr>
            <th className="border border-border-subtle p-1.5 text-left">ช่วงเงินได้สุทธิ</th>
            <th className="border border-border-subtle p-1.5 text-center">อัตรา</th>
            <th className="border border-border-subtle p-1.5 text-right">เงินได้ในช่วง</th>
            <th className="border border-border-subtle p-1.5 text-right">ภาษี</th>
          </tr>
        </thead>
        <tbody>
          {result.brackets.map((b) => (
            <tr key={b.index} className={b.isCurrent ? 'font-bold bg-brand-soft' : ''}>
              <td className="border border-border-subtle p-1.5">{b.label}</td>
              <td className="border border-border-subtle p-1.5 text-center tabular-nums">
                {formatRate(b.rate)}
              </td>
              <td className="border border-border-subtle p-1.5 text-right tabular-nums">
                {b.taxableInBand > 0 ? formatThb(b.taxableInBand) : '—'}
              </td>
              <td className="border border-border-subtle p-1.5 text-right tabular-nums">
                {b.tax > 0 ? formatThb(b.tax) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-5 text-xs text-ink-muted">
        กำหนดยื่นแบบปีภาษี {TAX_YEAR_BE}: แบบกระดาษภายใน {FILING_DEADLINES_2569.paperEnd} •
        ออนไลน์ (e-Filing) ภายใน {FILING_DEADLINES_2569.eFilingEnd} •
        เอกสารนี้จัดทำเพื่อการวางแผนภาษีเบื้องต้น กรุณาตรวจสอบกับกรมสรรพากร (rd.go.th) ก่อนยื่นแบบจริง
      </p>
    </div>
  );
}

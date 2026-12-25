import { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  FileDown,
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
} from 'lucide-react';
import { FILING_DEADLINES_2569, TAX_YEAR_BE } from '../constants/taxRules2569';
import type { TaxInput, TaxResult } from '../types/tax';
import { downloadTaxCsv } from '../utils/exportCsv';
import { downloadTaxPdf } from '../utils/exportPdf';
import { formatPercent, formatRate, formatThb } from '../utils/format';

interface ExportSummaryViewProps {
  input: TaxInput;
  result: TaxResult;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

function buildTextSummary(result: TaxResult): string {
  const d = result.deductions;
  const balanceLine =
    result.balanceStatus === 'refund'
      ? `คาดว่าจะได้เงินคืนภาษี: +${formatThb(Math.abs(result.balance))}`
      : result.balanceStatus === 'pay'
        ? `ต้องชำระภาษีเพิ่ม: ${formatThb(Math.abs(result.balance))}`
        : `ภาษีพอดีกับที่หักไว้: ฿0`;

  return [
    `สรุปคำนวณภาษีเงินได้บุคคลธรรมดา ปีภาษี ${TAX_YEAR_BE} (${result.formType})`,
    `----------------------------------------`,
    `รวมเงินได้ทั้งปี: ${formatThb(result.totalGross)}`,
    `หักค่าใช้จ่ายรวม: -${formatThb(result.totalExpense)}`,
    `หักค่าลดหย่อนรวม: -${formatThb(d.totalDeductions)}`,
    `เงินได้สุทธิ: ${formatThb(result.netIncome)}`,
    `ภาษีวิธีที่ 1 (ขั้นบันได): ${formatThb(result.method1Tax)}`,
    ...(result.non40_1Gross > 0
      ? [`ภาษีวิธีที่ 2 (0.5% รายได้นอกจาก 40(1)): ${formatThb(result.method2Raw)}`]
      : []),
    `ภาษีที่ต้องชำระจริง: ${formatThb(result.taxPayable)} (${result.method2Applies ? 'วิธีที่ 2' : 'วิธีที่ 1'})`,
    `อัตราภาษีเฉลี่ย: ${formatPercent(result.effectiveRate, 1)} | ฐานสูงสุด: ${formatRate(result.marginalRate)}`,
    `หัก ณ ที่จ่ายแล้ว (50 ทวิ): ${formatThb(result.withholdingTax)}`,
    balanceLine,
    `กำหนดยื่นแบบ: กระดาษ ${FILING_DEADLINES_2569.paperEnd} / ออนไลน์ ${FILING_DEADLINES_2569.eFilingEnd}`,
  ].join('\n');
}

export function ExportSummaryView({
  input,
  result,
  onNotify,
}: ExportSummaryViewProps) {
  const [pdfLoading, setPdfLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const d = result.deductions;

  const handleDownloadCsv = () => {
    try {
      downloadTaxCsv(input, result);
      onNotify('ดาวน์โหลดไฟล์ CSV เรียบร้อยแล้ว (รองรับภาษาไทยใน Excel)', 'success');
    } catch {
      onNotify('ไม่สามารถสร้างไฟล์ CSV ได้ กรุณาลองใหม่อีกครั้ง', 'error');
    }
  };

  const handleDownloadPdf = async () => {
    if (pdfLoading) return;
    setPdfLoading(true);
    try {
      await downloadTaxPdf(input, result);
      onNotify('ดาวน์โหลดรายงาน PDF ภาษาไทยเรียบร้อยแล้ว', 'success');
    } catch {
      onNotify(
        'ไม่สามารถสร้างไฟล์ PDF อัตโนมัติได้ ลองใช้ปุ่ม "พิมพ์รายงาน" เพื่อบันทึกเป็น PDF จากเบราว์เซอร์แทน',
        'error',
      );
    } finally {
      setPdfLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = async () => {
    const text = buildTextSummary(result);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      onNotify('คัดลอกสรุปผลการคำนวณเรียบร้อยแล้ว', 'success');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      onNotify('ไม่สามารถคัดลอกข้อความได้', 'error');
    }
  };

  const balanceLabel =
    result.balanceStatus === 'refund'
      ? 'คาดว่าจะได้เงินคืนภาษี'
      : result.balanceStatus === 'pay'
        ? 'ภาษีที่ต้องชำระเพิ่ม'
        : 'ภาษีพอดีกับที่หักไว้';

  const balanceColor =
    result.balanceStatus === 'refund'
      ? 'bg-emerald-soft border-emerald-border text-emerald-dark'
      : result.balanceStatus === 'pay'
        ? 'bg-amber-soft border-amber-border text-amber-dark'
        : 'bg-accent-soft border-accent-border text-accent-hover';

  const sheetRows: { label: string; value: string; note?: string; bold?: boolean; indent?: boolean }[] = [
    { label: 'เงินได้ 40(1) เงินเดือนและโบนัส', value: formatThb(result.gross40_1), indent: true },
    ...result.streamResults.map((s) => ({
      label: `${s.type.replace('_', '(') + ')'} ${s.label || 'รายได้เสริม'}`,
      value: formatThb(s.amount),
      note: s.includedInCombined40_1_2 ? 'รวมเพดาน 40(1)+40(2)' : `หัก คชจ. ${formatThb(s.expense)}`,
      indent: true,
    })),
    { label: 'รวมเงินได้พึงประเมินทั้งหมด', value: formatThb(result.totalGross), bold: true },
    { label: 'หักค่าใช้จ่ายรวม (40(1)–40(8))', value: `-${formatThb(result.totalExpense)}`, bold: true },
    { label: 'ลดหย่อนส่วนตัวและครอบครัว', value: `-${formatThb(d.familyTotal)}`, indent: true },
    { label: 'ประกันสังคม (ปี 2569)', value: `-${formatThb(d.sso)}`, note: 'สูงสุด 10,500', indent: true },
    {
      label: 'ประกันชีวิต + สุขภาพ (+ บำนาญเติมเต็ม)',
      value: `-${formatThb(d.lifeHealthTotal)}`,
      note: d.annuityToLifeGap > 0 ? `เติมเต็ม ${formatThb(d.annuityToLifeGap)}` : 'เพดาน 100,000',
      indent: true,
    },
    { label: 'ประกันสุขภาพบิดามารดา', value: `-${formatThb(d.parentHealth)}`, indent: true },
    {
      label: 'กลุ่มเกษียณรวม (PVD/GPF/RMF/บำนาญ/กอช.)',
      value: `-${formatThb(d.retirementTotal)}`,
      note: 'เพดาน 500,000',
      indent: true,
    },
    {
      label: 'Thai ESG / ESGX (ซื้อใหม่ปี 2569)',
      value: `-${formatThb(d.thaiEsgNewUsed)}`,
      note: 'เพดาน 300,000',
      indent: true,
    },
    {
      label: 'Thai ESGX (สับเปลี่ยน LTF ปี 2568)',
      value: `-${formatThb(d.thaiEsgxSwitchUsed)}`,
      note: 'เพดาน 50,000',
      indent: true,
    },
    { label: 'Solar Rooftop ปี 2569', value: `-${formatThb(d.solar)}`, note: 'เพดาน 200,000', indent: true },
    { label: 'ดอกเบี้ยกู้ยืมบ้าน', value: `-${formatThb(d.homeInterest)}`, note: 'เพดาน 100,000', indent: true },
    { label: 'บริจาคพรรคการเมือง', value: `-${formatThb(d.politicalDonation)}`, note: 'เพดาน 10,000', indent: true },
    {
      label: 'เงินบริจาค e-Donation (2 เท่า / 1 เท่า)',
      value: `-${formatThb(d.donationUsed)}`,
      note: `ไม่เกิน 10% (${formatThb(d.donationCap)})`,
      indent: true,
    },
    { label: 'รวมค่าลดหย่อนทั้งหมด', value: `-${formatThb(d.totalDeductions)}`, bold: true },
    { label: 'เงินได้สุทธิ (ฐานคำนวณภาษี)', value: formatThb(result.netIncome), bold: true },
  ];

  return (
    <div className="space-y-6">
      {/* Action Center */}
      <section className="fintech-card p-5 sm:p-6" aria-labelledby="export-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <FileDown className="h-5 w-5" />
            </div>
            <div>
              <h2 id="export-heading" className="text-xl font-bold text-ink">
                สรุปผลและส่งออกรายงานภาษี ปี {TAX_YEAR_BE}
              </h2>
              <p className="text-sm text-ink-secondary">
                ดาวน์โหลดไฟล์เก็บไว้เป็นหลักฐานสำหรับยื่นแบบ {result.formType}
              </p>
            </div>
          </div>
          <span className="rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-sm font-bold text-accent-hover">
            แบบ {result.formType}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            disabled={pdfLoading}
            onClick={handleDownloadPdf}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3.5 text-[15px] font-bold text-white shadow-sm shadow-brand/20 transition hover:bg-brand-hover disabled:opacity-70"
          >
            {pdfLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <FileText className="h-5 w-5" />
            )}
            <span>{pdfLoading ? 'กำลังสร้าง PDF...' : 'ดาวน์โหลด PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-brand px-4 py-3.5 text-[15px] font-bold text-white shadow-sm shadow-emerald-brand/20 transition hover:bg-emerald-dark"
          >
            <FileSpreadsheet className="h-5 w-5" />
            <span>ดาวน์โหลด CSV</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-white px-4 py-3.5 text-[15px] font-semibold text-ink transition hover:border-brand-border hover:bg-brand-soft hover:text-brand"
          >
            <Printer className="h-5 w-5" />
            <span>พิมพ์รายงาน</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-white px-4 py-3.5 text-[15px] font-semibold text-ink transition hover:border-accent-border hover:bg-accent-soft hover:text-accent-hover"
          >
            {copied ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-brand" />
            ) : (
              <ClipboardCopy className="h-5 w-5" />
            )}
            <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอกสรุป'}</span>
          </button>
        </div>

        <p className="mt-3 text-sm text-ink-muted">
          • <strong>PDF</strong> ใช้ฟอนต์ Noto Sans Thai ในตัว ไม่ต้องต่ออินเทอร์เน็ต •{' '}
          <strong>CSV</strong> เข้ารหัส UTF-8 BOM เปิดภาษาไทยใน Microsoft Excel ได้ทันที
        </p>
      </section>

      {/* Final Balance Banner */}
      <div className={`rounded-2xl border p-5 sm:p-6 ${balanceColor}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold opacity-90">{balanceLabel}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums sm:text-4xl">
              {result.balanceStatus === 'refund' ? '+' : ''}
              {formatThb(Math.abs(result.balance))}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 text-right text-sm tabular-nums sm:gap-6">
            <div>
              <p className="opacity-80">ภาษีที่ต้องชำระจริง</p>
              <p className="text-xl font-bold">{formatThb(result.taxPayable)}</p>
            </div>
            <div>
              <p className="opacity-80">หัก ณ ที่จ่ายแล้ว (50 ทวิ)</p>
              <p className="text-xl font-bold">{formatThb(result.withholdingTax)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Itemized Computation Sheet */}
      <section className="fintech-card overflow-hidden" aria-labelledby="sheet-heading">
        <div className="border-b border-border-subtle px-5 py-4 sm:px-6">
          <h3 id="sheet-heading" className="text-lg font-bold text-ink">
            ใบสรุปรายการคำนวณภาษี ({result.formType})
          </h3>
          <p className="text-sm text-ink-secondary">
            เรียงตามลำดับการคำนวณจริงของกรมสรรพากร • อัตราภาษีเฉลี่ย{' '}
            {formatPercent(result.effectiveRate, 1)} • ฐานสูงสุด {formatRate(result.marginalRate)}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-[15px]">
            <thead className="bg-surface-muted text-sm font-semibold text-ink-secondary">
              <tr>
                <th className="px-5 py-3 text-left sm:px-6">รายการ</th>
                <th className="px-4 py-3 text-left">หมายเหตุ</th>
                <th className="px-5 py-3 text-right sm:px-6">จำนวนเงิน (บาท)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {sheetRows.map((row, idx) => (
                <tr key={idx} className={row.bold ? 'bg-brand-soft/50 font-bold text-ink' : 'text-ink'}>
                  <td className={`px-5 py-3 sm:px-6 ${row.indent ? 'pl-8 sm:pl-10 text-ink-secondary' : ''}`}>
                    {row.label}
                  </td>
                  <td className="px-4 py-3 text-sm text-ink-muted">{row.note ?? ''}</td>
                  <td className="px-5 py-3 text-right tabular-nums sm:px-6">{row.value}</td>
                </tr>
              ))}
              <tr className="bg-surface-muted/60 font-semibold text-ink">
                <td className="px-5 py-3 sm:px-6">ภาษีวิธีที่ 1 (อัตราก้าวหน้า)</td>
                <td className="px-4 py-3 text-sm text-ink-muted">
                  ฐานสูงสุด {formatRate(result.marginalRate)}
                </td>
                <td className="px-5 py-3 text-right tabular-nums sm:px-6">
                  {formatThb(result.method1Tax)}
                </td>
              </tr>
              {result.non40_1Gross > 0 && (
                <tr className="bg-surface-muted/60 font-semibold text-ink">
                  <td className="px-5 py-3 sm:px-6">ภาษีวิธีที่ 2 (เหมา 0.5% รายได้นอกจาก 40(1))</td>
                  <td className="px-4 py-3 text-sm text-ink-muted">{result.method2Reason}</td>
                  <td className="px-5 py-3 text-right tabular-nums sm:px-6">
                    {formatThb(result.method2Raw)}
                  </td>
                </tr>
              )}
              <tr className="bg-brand-soft font-bold text-brand">
                <td className="px-5 py-3.5 sm:px-6">
                  ภาษีที่ต้องชำระจริง ({result.method2Applies ? 'วิธีที่ 2' : 'วิธีที่ 1'})
                </td>
                <td className="px-4 py-3.5 text-sm">
                  Effective Rate {formatPercent(result.effectiveRate, 2)}
                </td>
                <td className="px-5 py-3.5 text-right text-lg tabular-nums sm:px-6">
                  {formatThb(result.taxPayable)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

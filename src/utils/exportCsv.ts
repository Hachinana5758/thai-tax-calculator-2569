import { FILING_DEADLINES_2569, TAX_YEAR_BE } from '../constants/taxRules2569';
import type { TaxInput, TaxResult } from '../types/tax';
import { formatRate } from './format';

type CsvCell = string | number;

const FORMULA_PREFIX_RE = /^(?:[=+\-@\t\r\n]|\s+[=+\-@])/;

/**
 * Guard text cells against spreadsheet formula injection (CSV injection).
 * Numeric values are preserved cleanly as numbers.
 */
export function sanitizeCsvCell(cell: CsvCell): string {
  if (typeof cell === 'number') {
    if (!Number.isFinite(cell)) return '0';
    return String(Math.round(cell * 100) / 100);
  }
  const text = cell ?? '';
  return FORMULA_PREFIX_RE.test(text) ? `'${text}` : text;
}

/**
 * Escape a single cell according to RFC 4180.
 */
export function escapeCsvCell(cell: CsvCell): string {
  const safe = sanitizeCsvCell(cell);
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function toCsvLine(cells: CsvCell[]): string {
  return cells.map(escapeCsvCell).join(',');
}

/**
 * Build a UTF-8 BOM CSV string summarizing the full 2569 tax computation.
 * Compatible with Microsoft Excel Thai rendering.
 */
export function buildTaxCsv(input: TaxInput, result: TaxResult): string {
  const d = result.deductions;
  const rows: CsvCell[][] = [];

  rows.push(['หมวดหมู่', 'รายการ', 'จำนวนเงิน / ค่าที่ใช้สิทธิ์ (บาท)', 'หมายเหตุ / เพดาน']);
  rows.push(['ข้อมูลทั่วไป', 'ปีภาษี', TAX_YEAR_BE, 'พ.ศ. 2569 (ค.ศ. 2026)']);
  rows.push(['ข้อมูลทั่วไป', 'แบบแสดงรายการที่แนะนำ', result.formType, `ยื่นออนไลน์ถึง ${FILING_DEADLINES_2569.eFilingEnd}`]);
  rows.push(['ข้อมูลทั่วไป', 'รูปแบบการกรอกเงินเดือน', input.incomeMode === 'monthly' ? 'รายเดือน' : 'รายปี', '']);

  // Income
  rows.push(['รายได้', 'เงินได้ 40(1) เงินเดือนและโบนัส', result.gross40_1, 'ฐานคำนวณ PVD/GPF']);
  for (const stream of result.streamResults) {
    rows.push([
      `รายได้เสริม ${stream.type}`,
      stream.label || stream.type,
      stream.amount,
      stream.includedInCombined40_1_2
        ? 'รวมเพดานค่าใช้จ่าย 40(1)+40(2)'
        : `${stream.expenseNote} (ค่าใช้จ่าย ${Math.round(stream.expense).toLocaleString('th-TH')} บาท)`,
    ]);
  }
  if (result.includeDividendInCalc && result.thaiDividendGross > 0) {
    rows.push([
      'รายได้ปันผลไทย (§47 ทวิ)',
      'เงินปันผลหุ้นไทยรวมเครดิตภาษี (Gross-up)',
      result.dividendGrossUp,
      `ปันผลรับ ${Math.round(result.thaiDividendGross).toLocaleString('th-TH')} บาท + เครดิต ${Math.round(result.dividendTaxCredit).toLocaleString('th-TH')} บาท (CIT ${formatRate(result.thaiDividendCorporateRate)})`,
    ]);
  }
  if (result.foreignIncomeThb > 0) {
    rows.push([
      'รายได้ต่างประเทศ',
      'เงินได้ต่างประเทศที่นำเข้าไทยปี 2569',
      result.foreignIncomeThb,
      result.foreignTaxPaidThb > 0
        ? `ภาษีต่างประเทศที่ชำระไว้ ${Math.round(result.foreignTaxPaidThb).toLocaleString('th-TH')} บาท`
        : 'รวมคำนวณวิธีที่ 2',
    ]);
  }
  rows.push(['รายได้', 'รวมเงินได้พึงประเมินทั้งหมด', result.totalGross, '']);

  // Expenses
  rows.push(['ค่าใช้จ่าย', 'หักค่าใช้จ่าย 40(1)+40(2) รวม', result.combined40_1_2Expense, '50% สูงสุด 100,000 บาท']);
  rows.push(['ค่าใช้จ่าย', 'หักค่าใช้จ่ายรายได้อื่น (40(3)–40(8))', result.otherStreamsExpense, '']);
  rows.push(['ค่าใช้จ่าย', 'รวมค่าใช้จ่ายทั้งหมด', result.totalExpense, '']);

  // Family & Personal Allowances
  rows.push(['ค่าลดหย่อนครอบครัว', 'ค่าลดหย่อนส่วนตัว', d.personal, '60,000 บาท']);
  rows.push(['ค่าลดหย่อนครอบครัว', 'คู่สมรส (ไม่มีเงินได้)', d.spouse, '60,000 บาท']);
  rows.push(['ค่าลดหย่อนครอบครัว', 'บุตรคนที่ 1 / เกิดก่อน 2561', d.childFirst, '30,000 บาท/คน']);
  rows.push(['ค่าลดหย่อนครอบครัว', 'บุตรคนที่ 2+ (เกิดตั้งแต่ 2561)', d.childSecondPlus, '60,000 บาท/คน']);
  rows.push(['ค่าลดหย่อนครอบครัว', 'อุปการะเลี้ยงดูบิดามารดา', d.parents, '30,000 บาท/คน สูงสุด 4 คน']);
  rows.push(['ค่าลดหย่อนครอบครัว', 'อุปการะคนพิการ/ทุพพลภาพ', d.disabledCare, '60,000 บาท/คน']);
  rows.push(['ค่าลดหย่อนครอบครัว', 'ค่าฝากครรภ์และคลอดบุตร', d.maternity, 'ตามจริงสูงสุด 60,000 บาท']);

  // Protection & Health
  rows.push(['ประกันและสังคม', 'ประกันสังคม (ปี 2569)', d.sso, 'สูงสุด 10,500 บาท']);
  rows.push(['ประกันและสังคม', 'ประกันชีวิต', d.lifeRawUsed, 'รวมสุขภาพไม่เกิน 100,000 บาท']);
  rows.push(['ประกันและสังคม', 'ประกันสุขภาพตนเอง', d.healthUsed, 'ไม่เกิน 25,000 บาท']);
  rows.push(['ประกันและสังคม', 'เบี้ยบำนาญเติมเต็มช่องว่างประกันชีวิต+สุขภาพ', d.annuityToLifeGap, 'ตามกฎเติมเต็ม 100,000 บาท']);
  rows.push(['ประกันและสังคม', 'รวมประกันชีวิต + สุขภาพ (+ บำนาญเติมเต็ม)', d.lifeHealthTotal, 'เพดานรวม 100,000 บาท']);
  rows.push(['ประกันและสังคม', 'ประกันสุขภาพบิดามารดา', d.parentHealth, 'สูงสุด 15,000 บาท']);

  // Retirement
  rows.push(['เกษียณ (รวม 500,000)', 'PVD (กองทุนสำรองเลี้ยงชีพ)', d.pvdUsed, `เพดาน 15% ของ 40(1) = ${Math.round(d.pvdCap)}`]);
  rows.push(['เกษียณ (รวม 500,000)', 'GPF (กบข.)', d.gpfUsed, `เพดาน 30% ของ 40(1) = ${Math.round(d.gpfCap)}`]);
  rows.push(['เกษียณ (รวม 500,000)', 'RMF', d.rmfUsed, `เพดาน 30% ของเงินได้ = ${Math.round(d.rmfCap)}`]);
  rows.push(['เกษียณ (รวม 500,000)', 'ประกันชีวิตแบบบำนาญ (ส่วนเกษียณ)', d.annuityToRetirement, `เพดาน 15% ไม่เกิน 200,000 = ${Math.round(d.annuityRemCap)}`]);
  rows.push(['เกษียณ (รวม 500,000)', 'กอช. (NSF)', d.nsfUsed, 'สูงสุด 30,000 บาท']);
  rows.push(['เกษียณ (รวม 500,000)', 'รวมกลุ่มเกษียณที่ใช้สิทธิ์ได้จริง', d.retirementTotal, 'เพดานรวม 500,000 บาท']);

  // ESG / Green / Home
  rows.push(['ลงทุน ESG', 'Thai ESG / ESGX (ซื้อใหม่ปี 2569)', d.thaiEsgNewUsed, `สูงสุด 30% ไม่เกิน 300,000 = ${Math.round(d.thaiEsgNewCap)}`]);
  rows.push(['ลงทุน ESG', 'Thai ESGX (สับเปลี่ยน LTF ปี 2568)', d.thaiEsgxSwitchUsed, 'แยกวงเงินสูงสุด 50,000 บาท/ปี']);
  rows.push(['บ้านและพลังงานสะอาด', 'โซลาร์รูฟท็อป (Solar Rooftop 2569)', d.solar, 'สูงสุด 200,000 บาท (On-Grid ≤ 10 kWp)']);
  rows.push(['บ้านและพลังงานสะอาด', 'ดอกเบี้ยกู้ยืมเพื่อที่อยู่อาศัย', d.homeInterest, 'สูงสุด 100,000 บาท']);

  // Donations
  rows.push(['เงินบริจาค', 'บริจาคพรรคการเมือง', d.politicalDonation, 'สูงสุด 10,000 บาท (หักก่อนฐาน 10%)']);
  rows.push(['เงินบริจาค', 'e-Donation การศึกษา/กีฬา/รพ.รัฐ (2 เท่า)', d.donationEduWeighted, `เงินบริจาคจริง ${Math.round(input.deductions.donationEdu)}`]);
  rows.push(['เงินบริจาค', 'e-Donation ทั่วไป (1 เท่า)', d.donationGeneralWeighted, `เงินบริจาคจริง ${Math.round(input.deductions.donationGeneral)}`]);
  rows.push(['เงินบริจาค', 'รวม e-Donation ที่ใช้สิทธิ์ได้จริง', d.donationUsed, `ไม่เกิน 10% ของ ${Math.round(d.beforeDonationNet)} = ${Math.round(d.donationCap)}`]);
  rows.push(['สรุปค่าลดหย่อน', 'รวมค่าลดหย่อนทั้งหมด', d.totalDeductions, '']);

  // Net Income & Brackets
  rows.push(['สรุปภาษี', 'เงินได้สุทธิ (ฐานคำนวณภาษี)', result.netIncome, '']);
  for (const b of result.brackets) {
    rows.push([
      'ขั้นบันไดภาษี',
      `${b.label} (${formatRate(b.rate)})`,
      b.tax,
      `เงินได้ในช่วงนี้ ${Math.round(b.taxableInBand)} บาท`,
    ]);
  }

  // Method 1 vs Method 2 & Final Balance
  rows.push(['สรุปภาษี', 'ภาษีวิธีที่ 1 (อัตราก้าวหน้า)', result.method1Tax, `อัตราภาษีสูงสุด ${formatRate(result.marginalRate)}`]);
  rows.push(['สรุปภาษี', 'ภาษีวิธีที่ 2 (0.5% ของรายได้นอกจาก 40(1))', result.method2Raw, result.method2Reason]);
  rows.push(['สรุปภาษี', 'ภาษีที่ต้องชำระจริง', result.taxPayable, result.method2Applies ? 'ใช้วิธีที่ 2' : 'ใช้วิธีที่ 1']);
  rows.push(['สรุปภาษี', 'อัตราภาษีเฉลี่ย (Effective Rate)', `${(result.effectiveRate * 100).toFixed(2)}%`, '']);
  rows.push(['สรุปภาษี', 'ภาษีหัก ณ ที่จ่ายแล้ว (50 ทวิ)', result.withholdingTax, '']);
  if (result.pnd94TaxPaid > 0) {
    rows.push(['เครดิตภาษี', 'ภาษีครึ่งปีที่ชำระแล้ว (ภ.ง.ด.94)', result.pnd94TaxPaid, 'หักจากภาษีที่ต้องชำระ']);
  }
  if (result.dividendTaxCredit > 0) {
    rows.push([
      'เครดิตภาษี',
      'เครดิตภาษีเงินปันผลไทย (มาตรา 47 ทวิ)',
      result.dividendTaxCredit,
      `อัตราภาษีนิติบุคคล ${formatRate(result.thaiDividendCorporateRate)}`,
    ]);
  }
  if (result.foreignTaxCredit > 0) {
    rows.push([
      'เครดิตภาษี',
      'เครดิตภาษีต่างประเทศ (ตาม DTA)',
      result.foreignTaxCredit,
      `ภาษีไทยส่วนเงินได้ต่างประเทศไม่เกิน ${Math.round(result.thaiTaxAttributableToForeignIncome).toLocaleString('th-TH')} บาท`,
    ]);
  }
  if (result.pnd94TaxPaid > 0 || result.dividendTaxCredit > 0 || result.foreignTaxCredit > 0) {
    rows.push(['เครดิตภาษี', 'รวมภาษีหัก ณ ที่จ่ายและเครดิตภาษีทั้งหมด', result.totalTaxCredits, '']);
  }
  rows.push([
    'สรุปภาษี',
    result.balanceStatus === 'refund'
      ? 'คาดว่าจะได้รับเงินคืนภาษี'
      : result.balanceStatus === 'pay'
        ? 'ภาษีที่ต้องชำระเพิ่ม'
        : 'พอดี (ไม่ต้องชำระเพิ่ม/ไม่ได้คืน)',
    Math.abs(result.balance),
    result.balanceStatus === 'refund' ? 'คืนเงิน' : result.balanceStatus === 'pay' ? 'จ่ายเพิ่ม' : 'สมดุล',
  ]);
  rows.push(['สรุปภาษี', 'รายได้สุทธิหลังหักภาษีต่อปี', result.netIncomeAfterTax, '']);
  rows.push(['สรุปภาษี', 'รายได้สุทธิหลังหักภาษีต่อเดือน (เฉลี่ย)', result.monthlyNetAfterTax, '']);

  if (result.jointComparison) {
    const jc = result.jointComparison;
    const activeOption =
      jc.activeMode === 'joint_all'
        ? jc.jointAll
        : jc.activeMode === 'joint_non_40_1'
          ? jc.jointNon40_1
          : jc.separate;
    rows.push([
      'คู่สมรส',
      'วิธียื่นแบบคู่สมรสที่เลือก',
      activeOption.totalTax,
      activeOption.label,
    ]);
    for (const opt of [jc.separate, jc.jointAll, jc.jointNon40_1]) {
      const notes = [
        `ผู้มีเงินได้ ${Math.round(opt.taxpayerTax).toLocaleString('th-TH')} + คู่สมรส ${Math.round(opt.spouseTax).toLocaleString('th-TH')}`,
      ];
      if (opt.savingsVsSeparate > 0) {
        notes.push(`ประหยัดกว่าแยกยื่น ${Math.round(opt.savingsVsSeparate).toLocaleString('th-TH')} บาท`);
      } else if (opt.savingsVsSeparate < 0) {
        notes.push(`สูงกว่าแยกยื่น ${Math.round(Math.abs(opt.savingsVsSeparate)).toLocaleString('th-TH')} บาท`);
      }
      if (opt.recommended) notes.push('แนะนำ');
      rows.push(['เปรียบเทียบคู่สมรส', opt.label, opt.totalTax, notes.join(' | ')]);
    }
  }

  return `\uFEFF${rows.map(toCsvLine).join('\r\n')}\r\n`;
}

/**
 * Trigger a browser download of the UTF-8 BOM CSV summary file.
 */
export function downloadTaxCsv(
  input: TaxInput,
  result: TaxResult,
  filename = `thai-tax-2569-${result.formType === 'ภ.ง.ด.91' ? 'pnd91' : 'pnd90'}.csv`,
): void {
  const csvContent = buildTaxCsv(input, result);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

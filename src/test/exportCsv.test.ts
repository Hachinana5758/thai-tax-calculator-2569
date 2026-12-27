import { describe, expect, it } from 'vitest';
import { createEmptyTaxInput, TAX_PRESETS_2569 } from '../constants/taxRules2569';
import { buildTaxCsv, escapeCsvCell, sanitizeCsvCell } from '../utils/exportCsv';
import { calculateThaiTax2569 } from '../utils/taxEngine';

describe('exportCsv — UTF-8 BOM, RFC-4180 escaping & formula injection guard', () => {
  it('13. prepends UTF-8 BOM (\\uFEFF) and includes Thai headers and calculation totals', () => {
    const input = structuredClone(TAX_PRESETS_2569[2].input);
    const result = calculateThaiTax2569(input);
    const csv = buildTaxCsv(input, result);

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('หมวดหมู่,รายการ');
    expect(csv).toContain('ภ.ง.ด.90');
    expect(csv).toContain('รวมเงินได้พึงประเมินทั้งหมด');
    expect(csv).toContain('โซลาร์รูฟท็อป');
    expect(csv).toContain('Thai ESGX');
    expect(csv).toContain(String(result.totalGross));
    expect(csv).toContain(String(result.taxPayable));
  });

  it('escapes commas, double quotes, and newlines per RFC 4180', () => {
    expect(escapeCsvCell('รายได้, เสริม')).toBe('"รายได้, เสริม"');
    expect(escapeCsvCell('งาน "พิเศษ"')).toBe('"งาน ""พิเศษ"""');
    expect(escapeCsvCell('บรรทัด1\nบรรทัด2')).toBe('"บรรทัด1\nบรรทัด2"');
  });

  it('guards text cells against formula injection while preserving pure numeric values', () => {
    expect(sanitizeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(sanitizeCsvCell('+cmd|calc')).toBe("'+cmd|calc");
    expect(sanitizeCsvCell('-100')).toBe("'-100");
    expect(sanitizeCsvCell('@alert')).toBe("'@alert");
    expect(sanitizeCsvCell('\n=1+1')).toBe("'\n=1+1");
    expect(sanitizeCsvCell(' =1+1')).toBe("' =1+1");
    expect(sanitizeCsvCell('  +cmd')).toBe("'  +cmd");
    expect(sanitizeCsvCell(-6500)).toBe('-6500');
    expect(sanitizeCsvCell(12500.5)).toBe('12500.5');

    const maliciousInput = createEmptyTaxInput();
    maliciousInput.incomeStreams.push({
      id: 'evil',
      type: '40_8',
      label: '=HYPERLINK("https://evil.test","click")',
      amount: 100_000,
      expenseMode: 'standard',
      actualExpense: 0,
    });
    const result = calculateThaiTax2569(maliciousInput);
    const csv = buildTaxCsv(maliciousInput, result);
    expect(csv).toContain(`"'=HYPERLINK(""https://evil.test"",""click"")"`);
  });

  it('includes ภ.ง.ด.94, §47 ทวิ dividend credit, foreign income/credit, and spouse comparison when active', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.annual40_1 = 900_000;
    input.pnd94TaxPaid = 10_000;
    input.thaiDividendGross = 80_000;
    input.thaiDividendCorporateRate = 0.2;
    input.includeDividendInCalc = true;
    input.foreignIncomeThb = 150_000;
    input.foreignTaxPaidThb = 20_000;
    input.spouseFilingMode = 'joint_non_40_1';
    input.spouse40_1 = 400_000;
    const result = calculateThaiTax2569(input);
    const csv = buildTaxCsv(input, result);

    expect(csv).toContain('เงินปันผลหุ้นไทยรวมเครดิตภาษี (Gross-up)');
    expect(csv).toContain('เงินได้ต่างประเทศที่นำเข้าไทยปี 2569');
    expect(csv).toContain('ภาษีครึ่งปีที่ชำระแล้ว (ภ.ง.ด.94)');
    expect(csv).toContain('เครดิตภาษีเงินปันผลไทย (มาตรา 47 ทวิ)');
    expect(csv).toContain('เครดิตภาษีต่างประเทศ (ตาม DTA)');
    expect(csv).toContain('รวมภาษีหัก ณ ที่จ่ายและเครดิตภาษีทั้งหมด');
    expect(csv).toContain('เปรียบเทียบคู่สมรส');
  });
});

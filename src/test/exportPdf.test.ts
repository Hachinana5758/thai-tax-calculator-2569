import { describe, expect, it } from 'vitest';
import { createEmptyTaxInput, TAX_PRESETS_2569 } from '../constants/taxRules2569';
import { buildTaxPdfDefinition } from '../utils/exportPdf';
import { calculateThaiTax2569 } from '../utils/taxEngine';

describe('exportPdf — buildTaxPdfDefinition', () => {
  it('uses NotoSansThai font and contains full Thai 2569 report structure', () => {
    const input = structuredClone(TAX_PRESETS_2569[1].input);
    const result = calculateThaiTax2569(input);
    const docDef = buildTaxPdfDefinition(input, result);

    expect(docDef.pageSize).toBe('A4');
    expect(docDef.defaultStyle.font).toBe('NotoSansThai');
    expect(Array.isArray(docDef.content)).toBe(true);

    const serialized = JSON.stringify(docDef.content);
    expect(serialized).toContain('ปีภาษี 2569');
    expect(serialized).toContain('ภ.ง.ด.91');
    expect(serialized).toContain('สรุปรายได้และค่าใช้จ่าย');
    expect(serialized).toContain('สรุปค่าลดหย่อนและเงินได้สุทธิ');
    expect(serialized).toContain('การคำนวณภาษีแบบขั้นบันได');
    expect(serialized).toContain('โซลาร์รูฟท็อป');
  });

  it('includes explicit Method 2 alert notice when Method 2 applies', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.incomeStreams.push({
      id: 'm2',
      type: '40_8',
      label: 'ธุรกิจค้าปลีก',
      amount: 1_200_000,
      expenseMode: 'actual',
      actualExpense: 1_100_000,
    });
    const result = calculateThaiTax2569(input);
    const docDef = buildTaxPdfDefinition(input, result);
    const serialized = JSON.stringify(docDef.content);

    expect(result.method2Applies).toBe(true);
    expect(serialized).toContain('แจ้งเตือน: ต้องชำระภาษีตามวิธีที่ 2');
    expect(serialized).toContain('฿6,000');
  });

  it('includes advanced credit and spouse comparison sections without unsupported glyphs (≤ or •)', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.annual40_1 = 900_000;
    input.pnd94TaxPaid = 10_000;
    input.thaiDividendGross = 80_000;
    input.thaiDividendCorporateRate = 0.2;
    input.includeDividendInCalc = true;
    input.foreignIncomeThb = 150_000;
    input.foreignTaxPaidThb = 20_000;
    input.spouseFilingMode = 'joint_all';
    input.spouse40_1 = 400_000;
    const result = calculateThaiTax2569(input);
    const docDef = buildTaxPdfDefinition(input, result);
    const serialized = JSON.stringify(docDef.content);

    expect(serialized).toContain('เงินปันผลหุ้นไทยรวมเครดิต (มาตรา 47 ทวิ)');
    expect(serialized).toContain('เงินได้ต่างประเทศที่นำเข้าไทยปี 2569');
    expect(serialized).toContain('4. ภาษีที่ชำระล่วงหน้าและเครดิตภาษี');
    expect(serialized).toContain('ภาษีครึ่งปีที่ชำระแล้ว (ภ.ง.ด.94)');
    expect(serialized).toContain('เครดิตภาษีเงินปันผลไทย (มาตรา 47 ทวิ)');
    expect(serialized).toContain('เครดิตภาษีต่างประเทศ (ตาม DTA)');
    expect(serialized).toContain('5. เปรียบเทียบวิธียื่นแบบคู่สมรส');
    expect(serialized).not.toContain('≤');
    expect(serialized).not.toContain('•');
  });
});

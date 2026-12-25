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
});

import { FILING_DEADLINES_2569, TAX_YEAR_BE } from '../constants/taxRules2569';
import type { TaxInput, TaxResult } from '../types/tax';
import { formatPercent, formatRate, formatThb } from './format';

/**
 * Minimal structural typing for pdfmake doc definitions so we don't depend on
 * external @types/pdfmake packages and remain strictly type-safe.
 */
export interface PdfTableCell {
  text: string;
  bold?: boolean;
  color?: string;
  fillColor?: string;
  alignment?: 'left' | 'center' | 'right';
  fontSize?: number;
  margin?: [number, number, number, number];
  colSpan?: number;
}

export interface TDocumentDefinitions {
  pageSize: 'A4';
  pageMargins: [number, number, number, number];
  defaultStyle: {
    font: string;
    fontSize: number;
    lineHeight: number;
    color: string;
  };
  styles: Record<string, Record<string, unknown>>;
  content: unknown[];
  footer?: (currentPage: number, pageCount: number) => unknown;
}

const COLORS = {
  indigo: '#045D42',
  indigoSoft: '#E8F5EF',
  cyan: '#0D9488',
  cyanSoft: '#E6F6F4',
  emerald: '#045D42',
  emeraldSoft: '#E6F6EF',
  amber: '#B45309',
  amberSoft: '#FFFBEB',
  slate: '#0B1B22',
  slateMuted: '#43575C',
  slateLight: '#64787D',
  border: '#E1E8E6',
  stripe: '#F4F8F7',
};

const MODERN_TABLE_LAYOUT = {
  hLineWidth: (i: number, node: { table: { body: unknown[] } }) =>
    i === 0 || i === 1 || i === node.table.body.length ? 0 : 0.6,
  vLineWidth: () => 0,
  hLineColor: () => COLORS.border,
  paddingLeft: () => 8,
  paddingRight: () => 8,
  paddingTop: () => 5.5,
  paddingBottom: () => 5.5,
};

function summaryRow(label: string, value: string, note = '', highlight = false): PdfTableCell[] {
  const fill = highlight ? COLORS.indigoSoft : undefined;
  return [
    { text: label, bold: highlight, color: COLORS.slate, fillColor: fill },
    { text: value, bold: highlight, alignment: 'right', color: highlight ? COLORS.indigo : COLORS.slate, fillColor: fill },
    { text: note, color: COLORS.slateLight, fontSize: 9, fillColor: fill },
  ];
}

/**
 * Pure, testable pdfmake document definition builder using self-hosted NotoSansThai.
 */
export function buildTaxPdfDefinition(
  input: TaxInput,
  result: TaxResult,
): TDocumentDefinitions {
  const d = result.deductions;

  const balanceLabel =
    result.balanceStatus === 'refund'
      ? 'คาดว่าจะได้รับเงินคืนภาษี'
      : result.balanceStatus === 'pay'
        ? 'ภาษีที่ต้องชำระเพิ่ม'
        : 'ภาษีพอดีกับที่หักไว้';

  const balanceColor =
    result.balanceStatus === 'refund'
      ? COLORS.emerald
      : result.balanceStatus === 'pay'
        ? COLORS.amber
        : COLORS.indigo;

  const balanceBg =
    result.balanceStatus === 'refund'
      ? COLORS.emeraldSoft
      : result.balanceStatus === 'pay'
        ? COLORS.amberSoft
        : COLORS.indigoSoft;

  const incomeRows: PdfTableCell[][] = [
    [
      { text: 'รายการรายได้ / ค่าใช้จ่าย', bold: true, color: '#FFFFFF', fillColor: COLORS.indigo },
      { text: 'จำนวนเงิน', bold: true, color: '#FFFFFF', fillColor: COLORS.indigo, alignment: 'right' },
      { text: 'หมายเหตุ', bold: true, color: '#FFFFFF', fillColor: COLORS.indigo },
    ],
    summaryRow(
      'เงินได้ 40(1) เงินเดือนและโบนัส',
      formatThb(result.gross40_1),
      input.incomeMode === 'monthly'
        ? `${formatThb(input.monthlySalary)}/ด. + โบนัส ${formatThb(input.bonus)}`
        : 'กรอกแบบรายปี',
    ),
  ];

  for (const stream of result.streamResults) {
    incomeRows.push(
      summaryRow(
        `${stream.type.replace('_', '(') + ')'} ${stream.label || 'รายได้เสริม'}`,
        formatThb(stream.amount),
        stream.includedInCombined40_1_2
          ? 'รวมเพดานค่าใช้จ่าย 40(1)+40(2)'
          : `หักค่าใช้จ่าย ${formatThb(stream.expense)}`,
      ),
    );
  }

  if (result.includeDividendInCalc && result.thaiDividendGross > 0) {
    incomeRows.push(
      summaryRow(
        'เงินปันผลหุ้นไทยรวมเครดิต (มาตรา 47 ทวิ)',
        formatThb(result.dividendGrossUp),
        `ปันผล ${formatThb(result.thaiDividendGross)} + เครดิต ${formatThb(result.dividendTaxCredit)} | CIT ${formatRate(result.thaiDividendCorporateRate)}`,
      ),
    );
  }
  if (result.foreignIncomeThb > 0) {
    incomeRows.push(
      summaryRow(
        'เงินได้ต่างประเทศที่นำเข้าไทยปี 2569',
        formatThb(result.foreignIncomeThb),
        result.foreignTaxPaidThb > 0
          ? `ภาษีต่างประเทศที่ชำระไว้ ${formatThb(result.foreignTaxPaidThb)}`
          : 'รวมคำนวณวิธีที่ 2',
      ),
    );
  }

  incomeRows.push(summaryRow('รวมเงินได้พึงประเมินทั้งหมด', formatThb(result.totalGross), `แบบ ${result.formType}`, true));
  incomeRows.push(
    summaryRow(
      'หักค่าใช้จ่ายรวม',
      `-${formatThb(result.totalExpense)}`,
      `40(1)+40(2) = ${formatThb(result.combined40_1_2Expense)}`,
    ),
  );

  const deductionRows: PdfTableCell[][] = [
    [
      { text: 'รายการค่าลดหย่อน (ปีภาษี 2569)', bold: true, color: '#FFFFFF', fillColor: COLORS.indigo },
      { text: 'ใช้สิทธิ์จริง', bold: true, color: '#FFFFFF', fillColor: COLORS.indigo, alignment: 'right' },
      { text: 'เพดาน / กฎเกณฑ์', bold: true, color: '#FFFFFF', fillColor: COLORS.indigo },
    ],
    summaryRow('ส่วนตัวและครอบครัว', formatThb(d.familyTotal), 'ส่วนตัว 60,000 + คู่สมรส/บุตร/พ่อแม่/ฯลฯ'),
    summaryRow('ประกันสังคม (ปี 2569)', formatThb(d.sso), 'สูงสุด 10,500 บาท'),
    summaryRow(
      'ประกันชีวิต + สุขภาพ (+ บำนาญเติมเต็ม)',
      formatThb(d.lifeHealthTotal),
      d.annuityToLifeGap > 0
        ? `ดึงบำนาญมาเติม ${formatThb(d.annuityToLifeGap)}`
        : 'สุขภาพไม่เกิน 25,000 / รวมไม่เกิน 100,000',
    ),
    summaryRow('ประกันสุขภาพบิดามารดา', formatThb(d.parentHealth), 'สูงสุด 15,000 บาท'),
    summaryRow(
      'กลุ่มเกษียณรวม (PVD/GPF/RMF/บำนาญ/กอช.)',
      formatThb(d.retirementTotal),
      'เพดานรวม 500,000 บาท',
    ),
    summaryRow(
      'Thai ESG / ESGX (ซื้อใหม่ปี 2569)',
      formatThb(d.thaiEsgNewUsed),
      `30% ไม่เกิน 300,000 (เพดานคุณ ${formatThb(d.thaiEsgNewCap)})`,
    ),
    summaryRow('Thai ESGX (สับเปลี่ยน LTF ปี 2568)', formatThb(d.thaiEsgxSwitchUsed), 'ส่วนเกิน 300,000 แบ่ง 4 ปี (ไม่เกิน 50,000/ปี)'),
    summaryRow('โซลาร์รูฟท็อป (Solar Rooftop 2569)', formatThb(d.solar), 'On-Grid เชื่อมต่อแล้ว, e-Tax เต็มรูป, ไม่เกิน 200,000'),
    summaryRow('ดอกเบี้ยกู้ยืมเพื่อที่อยู่อาศัย', formatThb(d.homeInterest), 'สูงสุด 100,000 บาท'),
    summaryRow('บริจาคพรรคการเมือง', formatThb(d.politicalDonation), 'สูงสุด 10,000 บาท (ก่อนฐาน 10%)'),
    summaryRow(
      'e-Donation (แยกเพดาน 2x และ 1x ตามลำดับ)',
      formatThb(d.donationUsed),
      `เพดาน 2x สูงสุด 10% (${formatThb(d.donationCap)}) แล้วจึงคิด 1x จากส่วนที่เหลือ`,
    ),
    summaryRow('รวมค่าลดหย่อนทั้งหมด', formatThb(d.totalDeductions), '', true),
    summaryRow('เงินได้สุทธิ (ฐานคำนวณภาษี)', formatThb(result.netIncome), '', true),
  ];

  const bracketRows: PdfTableCell[][] = [
    [
      { text: 'ช่วงเงินได้สุทธิ', bold: true, color: '#FFFFFF', fillColor: COLORS.cyan },
      { text: 'อัตรา', bold: true, color: '#FFFFFF', fillColor: COLORS.cyan, alignment: 'center' },
      { text: 'เงินได้ในช่วง', bold: true, color: '#FFFFFF', fillColor: COLORS.cyan, alignment: 'right' },
      { text: 'ภาษี', bold: true, color: '#FFFFFF', fillColor: COLORS.cyan, alignment: 'right' },
    ],
    ...result.brackets.map((b, idx): PdfTableCell[] => {
      const fill = b.isCurrent ? COLORS.cyanSoft : idx % 2 === 1 ? COLORS.stripe : undefined;
      return [
        { text: b.label, bold: b.isCurrent, fillColor: fill },
        { text: formatRate(b.rate), bold: b.isCurrent, alignment: 'center', fillColor: fill },
        { text: formatThb(b.taxableInBand), alignment: 'right', fillColor: fill },
        { text: formatThb(b.tax), bold: b.isCurrent, alignment: 'right', fillColor: fill },
      ];
    }),
  ];

  const content: unknown[] = [
    // Header Banner
    {
      table: {
        widths: ['*', 96],
        body: [
          [
            {
              stack: [
                {
                  text: `สรุปการคำนวณภาษีเงินได้บุคคลธรรมดา ปีภาษี ${TAX_YEAR_BE}`,
                  fontSize: 16,
                  bold: true,
                  color: '#FFFFFF',
                },
                {
                  text: `แบบแสดงรายการที่แนะนำ: ${result.formType}  |  กำหนดยื่นออนไลน์ถึง ${FILING_DEADLINES_2569.eFilingEnd}`,
                  fontSize: 10,
                  color: '#E0E7FF',
                  margin: [0, 3, 0, 0],
                },
              ],
              fillColor: COLORS.indigo,
              margin: [14, 12, 8, 12],
              border: [false, false, false, false],
            },
            {
              stack: [
                { text: 'ปีภาษี', fontSize: 9, color: '#E0E7FF', alignment: 'right', noWrap: true },
                { text: String(TAX_YEAR_BE), fontSize: 20, bold: true, color: '#FFFFFF', alignment: 'right', noWrap: true },
              ],
              fillColor: COLORS.indigo,
              margin: [4, 12, 16, 12],
              border: [false, false, false, false],
            },
          ],
        ],
      },
      layout: 'noBorders',
      margin: [0, 0, 0, 12],
    },

    // KPI Cards Row
    {
      columns: [
        {
          width: '*',
          table: {
            widths: ['*'],
            body: [
              [
                {
                  stack: [
                    { text: 'ภาษีที่ต้องชำระจริง', fontSize: 9, color: COLORS.slateMuted },
                    { text: formatThb(result.taxPayable), fontSize: 16, bold: true, color: COLORS.indigo },
                    {
                      text: `อัตราเฉลี่ย ${formatPercent(result.effectiveRate)} | สูงสุด ${formatRate(result.marginalRate)}`,
                      fontSize: 8.5,
                      color: COLORS.slateLight,
                    },
                  ],
                  fillColor: COLORS.indigoSoft,
                  margin: [10, 8, 10, 8],
                },
              ],
            ],
          },
          layout: {
            hLineColor: () => COLORS.border,
            vLineColor: () => COLORS.border,
          },
        },
        { width: 8, text: '' },
        {
          width: '*',
          table: {
            widths: ['*'],
            body: [
              [
                {
                  stack: [
                    { text: balanceLabel, fontSize: 9, color: COLORS.slateMuted },
                    {
                      text: `${result.balanceStatus === 'refund' ? '+' : ''}${formatThb(Math.abs(result.balance))}`,
                      fontSize: 16,
                      bold: true,
                      color: balanceColor,
                    },
                    {
                      text:
                        result.pnd94TaxPaid > 0 || result.dividendTaxCredit > 0 || result.foreignTaxCredit > 0
                          ? `รวมหัก ณ ที่จ่ายและเครดิต ${formatThb(result.totalTaxCredits)}`
                          : `หัก ณ ที่จ่ายแล้ว ${formatThb(result.withholdingTax)}`,
                      fontSize: 8.5,
                      color: COLORS.slateLight,
                    },
                  ],
                  fillColor: balanceBg,
                  margin: [10, 8, 10, 8],
                },
              ],
            ],
          },
          layout: {
            hLineColor: () => COLORS.border,
            vLineColor: () => COLORS.border,
          },
        },
        { width: 8, text: '' },
        {
          width: '*',
          table: {
            widths: ['*'],
            body: [
              [
                {
                  stack: [
                    { text: 'รายได้สุทธิหลังหักภาษี/ปี', fontSize: 9, color: COLORS.slateMuted },
                    { text: formatThb(result.netIncomeAfterTax), fontSize: 16, bold: true, color: COLORS.slate },
                    {
                      text: `เฉลี่ย ${formatThb(result.monthlyNetAfterTax)} / เดือน`,
                      fontSize: 8.5,
                      color: COLORS.slateLight,
                    },
                  ],
                  fillColor: COLORS.stripe,
                  margin: [10, 8, 10, 8],
                },
              ],
            ],
          },
          layout: {
            hLineColor: () => COLORS.border,
            vLineColor: () => COLORS.border,
          },
        },
      ],
      margin: [0, 0, 0, 14],
    },

    // Income Table
    { text: '1. สรุปรายได้และค่าใช้จ่าย', style: 'sectionTitle' },
    {
      table: {
        headerRows: 1,
        widths: ['*', 95, 165],
        body: incomeRows,
      },
      layout: MODERN_TABLE_LAYOUT,
      margin: [0, 0, 0, 12],
    },

    // Deductions Table
    { text: '2. สรุปค่าลดหย่อนและเงินได้สุทธิ', style: 'sectionTitle' },
    {
      table: {
        headerRows: 1,
        widths: ['*', 95, 165],
        body: deductionRows,
      },
      layout: MODERN_TABLE_LAYOUT,
      margin: [0, 0, 0, 12],
    },

    // Brackets Table
    { text: '3. การคำนวณภาษีแบบขั้นบันได (วิธีที่ 1)', style: 'sectionTitle' },
    {
      table: {
        headerRows: 1,
        widths: ['*', 60, 100, 100],
        body: bracketRows,
      },
      layout: MODERN_TABLE_LAYOUT,
      margin: [0, 0, 0, 12],
    },

    // Method 2 Notice Box
    {
      table: {
        widths: ['*'],
        body: [
          [
            {
              stack: [
                {
                  text: result.method2Applies
                    ? 'แจ้งเตือน: ต้องชำระภาษีตามวิธีที่ 2 (0.5% ของรายได้นอกจาก 40(1))'
                    : 'ผลการตรวจสอบภาษีวิธีที่ 2 (0.5% ของรายได้นอกจาก 40(1))',
                  bold: true,
                  fontSize: 10.5,
                  color: result.method2Applies ? COLORS.amber : COLORS.slate,
                },
                {
                  text: `วิธีที่ 1: ${formatThb(result.method1Tax)}  |  วิธีที่ 2 (0.5%): ${formatThb(result.method2Raw)}  —  ${result.method2Reason}`,
                  fontSize: 9.5,
                  color: COLORS.slateMuted,
                  margin: [0, 3, 0, 0],
                },
              ],
              fillColor: result.method2Applies ? COLORS.amberSoft : COLORS.stripe,
              margin: [10, 8, 10, 8],
            },
          ],
        ],
      },
      layout: {
        hLineColor: () => (result.method2Applies ? '#FDE68A' : COLORS.border),
        vLineColor: () => (result.method2Applies ? '#FDE68A' : COLORS.border),
      },
      margin: [0, 0, 0, 10],
    },

    // Conditional Tax Credits Section (ภ.ง.ด.94 / §47 ทวิ / DTA)
    ...(result.pnd94TaxPaid > 0 || result.dividendTaxCredit > 0 || result.foreignTaxCredit > 0
      ? [
          { text: '4. ภาษีที่ชำระล่วงหน้าและเครดิตภาษี', style: 'sectionTitle' },
          {
            table: {
              headerRows: 1,
              widths: ['*', 95, 165],
              body: [
                [
                  { text: 'รายการเครดิตภาษี', bold: true, color: '#FFFFFF', fillColor: COLORS.indigo },
                  { text: 'จำนวนเงิน', bold: true, color: '#FFFFFF', fillColor: COLORS.indigo, alignment: 'right' },
                  { text: 'หมายเหตุ', bold: true, color: '#FFFFFF', fillColor: COLORS.indigo },
                ],
                summaryRow('ภาษีหัก ณ ที่จ่าย (50 ทวิ)', formatThb(result.withholdingTax), ''),
                ...(result.pnd94TaxPaid > 0
                  ? [summaryRow('ภาษีครึ่งปีที่ชำระแล้ว (ภ.ง.ด.94)', formatThb(result.pnd94TaxPaid), 'หักออกจากภาษีที่ต้องชำระ')]
                  : []),
                ...(result.dividendTaxCredit > 0
                  ? [
                      summaryRow(
                        'เครดิตภาษีเงินปันผลไทย (มาตรา 47 ทวิ)',
                        formatThb(result.dividendTaxCredit),
                        `อัตรา CIT ${formatRate(result.thaiDividendCorporateRate)}`,
                      ),
                    ]
                  : []),
                ...(result.foreignTaxCredit > 0
                  ? [
                      summaryRow(
                        'เครดิตภาษีต่างประเทศ (ตาม DTA)',
                        formatThb(result.foreignTaxCredit),
                        `เพดานภาษีไทยส่วนนี้ไม่เกิน ${formatThb(result.thaiTaxAttributableToForeignIncome)}`,
                      ),
                    ]
                  : []),
                summaryRow('รวมภาษีหัก ณ ที่จ่ายและเครดิตทั้งหมด', formatThb(result.totalTaxCredits), '', true),
              ] as PdfTableCell[][],
            },
            layout: MODERN_TABLE_LAYOUT,
            margin: [0, 0, 0, 12],
          },
        ]
      : []),

    // Conditional Spouse Filing Mode Comparison
    ...(result.jointComparison
      ? [
          {
            text:
              result.pnd94TaxPaid > 0 || result.dividendTaxCredit > 0 || result.foreignTaxCredit > 0
                ? '5. เปรียบเทียบวิธียื่นแบบคู่สมรส'
                : '4. เปรียบเทียบวิธียื่นแบบคู่สมรส',
            style: 'sectionTitle',
          },
          {
            table: {
              headerRows: 1,
              widths: ['*', 95, 165],
              body: [
                [
                  { text: 'วิธียื่นแบบ', bold: true, color: '#FFFFFF', fillColor: COLORS.cyan },
                  { text: 'ภาษีรวมทั้งคู่', bold: true, color: '#FFFFFF', fillColor: COLORS.cyan, alignment: 'right' },
                  { text: 'เปรียบเทียบ / สถานะ', bold: true, color: '#FFFFFF', fillColor: COLORS.cyan },
                ],
                ...[
                  result.jointComparison.separate,
                  result.jointComparison.jointAll,
                  result.jointComparison.jointNon40_1,
                ].map((opt) => {
                  const statusParts: string[] = [];
                  if (opt.mode === result.jointComparison?.activeMode) statusParts.push('ที่เลือก');
                  if (opt.recommended) statusParts.push('แนะนำ');
                  if (opt.savingsVsSeparate > 0) {
                    statusParts.push(`ประหยัด ${formatThb(opt.savingsVsSeparate)}`);
                  } else if (opt.savingsVsSeparate < 0) {
                    statusParts.push(`สูงกว่า ${formatThb(Math.abs(opt.savingsVsSeparate))}`);
                  }
                  const note =
                    statusParts.length > 0
                      ? statusParts.join(' | ')
                      : `ผู้มีเงินได้ ${formatThb(opt.taxpayerTax)} + คู่สมรส ${formatThb(opt.spouseTax)}`;
                  return summaryRow(opt.label, formatThb(opt.totalTax), note, opt.recommended);
                }),
              ] as PdfTableCell[][],
            },
            layout: MODERN_TABLE_LAYOUT,
            margin: [0, 0, 0, 12],
          },
        ]
      : []),

    {
      text: `หมายเหตุ: เอกสารนี้สร้างขึ้นเพื่อการวางแผนภาษีเบื้องต้นเท่านั้น กรุณาตรวจสอบข้อมูลและหลักฐานการลดหย่อนอีกครั้งก่อนยื่นแบบกับกรมสรรพากร (ยื่นกระดาษ: ${FILING_DEADLINES_2569.paperStart} – ${FILING_DEADLINES_2569.paperEnd} | e-Filing: ${FILING_DEADLINES_2569.eFilingStart} – ${FILING_DEADLINES_2569.eFilingEnd})`,
      fontSize: 8.5,
      color: COLORS.slateLight,
    },
  ];

  return {
    pageSize: 'A4',
    pageMargins: [28, 28, 28, 36],
    defaultStyle: {
      font: 'NotoSansThai',
      fontSize: 10,
      lineHeight: 1.35,
      color: COLORS.slate,
    },
    styles: {
      sectionTitle: {
        fontSize: 11.5,
        bold: true,
        color: COLORS.indigo,
        margin: [0, 4, 0, 6],
      },
    },
    content,
    footer: (currentPage: number, pageCount: number) => ({
      text: `เครื่องคำนวณภาษีเงินได้บุคคลธรรมดา ปีภาษี ${TAX_YEAR_BE}  |  หน้า ${currentPage} / ${pageCount}`,
      alignment: 'center',
      fontSize: 8.5,
      color: COLORS.slateLight,
      margin: [0, 10, 0, 0],
    }),
  };
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

let cachedFontVfs: { regular: string; bold: string } | null = null;

async function loadBundledThaiFonts(): Promise<{ regular: string; bold: string }> {
  if (cachedFontVfs) return cachedFontVfs;
  const base = import.meta.env.BASE_URL ?? '/';
  const [regRes, boldRes] = await Promise.all([
    fetch(`${base}fonts/NotoSansThai-Regular.ttf`),
    fetch(`${base}fonts/NotoSansThai-Bold.ttf`),
  ]);

  if (!regRes.ok || !boldRes.ok) {
    throw new Error('ไม่สามารถโหลดไฟล์ฟอนต์ NotoSansThai สำหรับสร้าง PDF ได้');
  }

  const [regBuf, boldBuf] = await Promise.all([
    regRes.arrayBuffer(),
    boldRes.arrayBuffer(),
  ]);

  cachedFontVfs = {
    regular: arrayBufferToBase64(regBuf),
    bold: arrayBufferToBase64(boldBuf),
  };
  return cachedFontVfs;
}

interface PdfMakeLike {
  vfs?: Record<string, string>;
  fonts?: Record<string, Record<string, string>>;
  addVirtualFileSystem?: (vfs: Record<string, string>) => void;
  addFonts?: (fonts: Record<string, Record<string, string>>) => void;
  createPdf: (docDef: TDocumentDefinitions) => {
    download: (filename?: string) => void | Promise<void>;
  };
}

/**
 * Lazy-load pdfmake, embed self-hosted NotoSansThai TTF fonts from /fonts/,
 * and trigger browser PDF download with zero external CDN dependencies.
 */
export async function downloadTaxPdf(
  input: TaxInput,
  result: TaxResult,
  filename = `thai-tax-2569-${result.formType === 'ภ.ง.ด.91' ? 'pnd91' : 'pnd90'}.pdf`,
): Promise<void> {
  const [mod, fonts] = await Promise.all([
    // @ts-expect-error -- pdfmake browser bundle ships without TypeScript declarations
    import('pdfmake/build/pdfmake.js'),
    loadBundledThaiFonts(),
  ]);

  const pdfMake = ((mod as unknown as { default?: PdfMakeLike }).default ??
    (mod as unknown as PdfMakeLike));

  const vfsPayload = {
    'NotoSansThai-Regular.ttf': fonts.regular,
    'NotoSansThai-Bold.ttf': fonts.bold,
  };

  const fontMap = {
    NotoSansThai: {
      normal: 'NotoSansThai-Regular.ttf',
      bold: 'NotoSansThai-Bold.ttf',
      italics: 'NotoSansThai-Regular.ttf',
      bolditalics: 'NotoSansThai-Bold.ttf',
    },
  };

  if (typeof pdfMake.addVirtualFileSystem === 'function') {
    pdfMake.addVirtualFileSystem(vfsPayload);
  } else {
    pdfMake.vfs = { ...(pdfMake.vfs ?? {}), ...vfsPayload };
  }

  if (typeof pdfMake.addFonts === 'function') {
    pdfMake.addFonts(fontMap);
  } else {
    pdfMake.fonts = { ...(pdfMake.fonts ?? {}), ...fontMap };
  }

  const docDefinition = buildTaxPdfDefinition(input, result);
  await pdfMake.createPdf(docDefinition).download(filename);
}

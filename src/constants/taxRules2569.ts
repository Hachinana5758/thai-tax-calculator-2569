import type {
  ExtraIncomeType,
  LiberalSubType,
  RentalSubType,
  TaxInput,
  TaxPreset,
} from '../types/tax';

export const TAX_YEAR_BE = 2569;
export const TAX_YEAR_CE = 2026;
export const STORAGE_KEY = 'thai_tax_2569_v2';
export const STORAGE_VERSION = 3;

export const FILING_DEADLINES_2569 = {
  paperStart: '1 มกราคม 2570',
  paperEnd: '31 มีนาคม 2570',
  eFilingStart: '1 มกราคม 2570',
  eFilingEnd: '8 เมษายน 2570',
} as const;

export interface BracketDef {
  min: number;
  max: number | null;
  rate: number;
  label: string;
}

export const TAX_BRACKETS_2569: readonly BracketDef[] = [
  { min: 0, max: 150_000, rate: 0, label: '0 – 150,000 บาท' },
  { min: 150_000, max: 300_000, rate: 0.05, label: '150,001 – 300,000 บาท' },
  { min: 300_000, max: 500_000, rate: 0.1, label: '300,001 – 500,000 บาท' },
  { min: 500_000, max: 750_000, rate: 0.15, label: '500,001 – 750,000 บาท' },
  { min: 750_000, max: 1_000_000, rate: 0.2, label: '750,001 – 1,000,000 บาท' },
  { min: 1_000_000, max: 2_000_000, rate: 0.25, label: '1,000,001 – 2,000,000 บาท' },
  { min: 2_000_000, max: 5_000_000, rate: 0.3, label: '2,000,001 – 5,000,000 บาท' },
  { min: 5_000_000, max: null, rate: 0.35, label: 'มากกว่า 5,000,000 บาท' },
] as const;

export const TAX_CAPS_2569 = {
  // Expense caps
  expense40_1_2Rate: 0.5,
  expense40_1_2Max: 100_000,
  expense40_3Rate: 0.5,
  expense40_3Max: 100_000,
  expense40_7Rate: 0.6,
  expense40_8Rate: 0.6,

  // Personal & Family allowances
  personal: 60_000,
  spouse: 60_000,
  childFirst: 30_000,
  childSecondPlus: 60_000,
  parentEach: 30_000,
  parentMaxCount: 4,
  disabledCareEach: 60_000,
  maternityMax: 60_000,

  // Social Security 2569 (Section 33: wage base 17,500 * 5% * 12 = 10,500)
  ssoRate: 0.05,
  ssoMaxWageMonthly: 17_500,
  ssoMaxAnnual: 10_500,
  ssoSection39Annual: 5_184,

  // Insurance
  lifeMax: 100_000,
  healthMax: 25_000,
  lifeHealthCombinedMax: 100_000,
  parentHealthMax: 15_000,

  // Retirement (shared 500,000 THB cap)
  pvdWageRate: 0.15,
  gpfWageRate: 0.3,
  rmfIncomeRate: 0.3,
  annuityIncomeRate: 0.15,
  annuityMax: 200_000,
  nsfMax: 30_000,
  retirementCombinedMax: 500_000,

  // Thai ESG / ESGX (2569)
  thaiEsgNewIncomeRate: 0.3,
  thaiEsgNewMax: 300_000,
  thaiEsgxSwitchMax: 50_000,

  // Green & Home
  solarMax: 200_000,
  homeInterestMax: 100_000,

  // Donations
  politicalDonationMax: 10_000,
  donationEduMultiplier: 2,
  donationGeneralMultiplier: 1,
  donationNetIncomeRate: 0.1,

  // Method 2 (0.5% on non-40(1))
  method2MinNon40_1: 120_000,
  method2Rate: 0.005,
  method2MinTaxThreshold: 5_000,

  // Dividend §47 ทวิ default corporate tax rate
  defaultDividendCorporateRate: 0.2,

  // Thai ESGX LTF switch base threshold (2568 first-year allowance)
  thaiEsgxLtfFirstYearThreshold: 300_000,
  thaiEsgxLtfSubsequentYears: 4,
} as const;

export const RENTAL_EXPENSE_RATES: Record<RentalSubType, { rate: number; label: string }> = {
  building: { rate: 0.3, label: 'บ้าน / อาคาร / ยานพาหนะ (30%)' },
  agri_land: { rate: 0.2, label: 'ที่ดินเพื่อการเกษตร (20%)' },
  other_land: { rate: 0.15, label: 'ที่ดินประเภทอื่น (15%)' },
  other: { rate: 0.1, label: 'ทรัพย์สินอื่น (10%)' },
};

export const LIBERAL_EXPENSE_RATES: Record<LiberalSubType, { rate: number; label: string }> = {
  medical: { rate: 0.6, label: 'การประกอบโรคศิลปะ / แพทย์ / ประณีตศิลปกรรม (60%)' },
  other: { rate: 0.3, label: 'กฎหมาย / วิศวกรรม / สถาปัตย์ / บัญชี (30%)' },
};

export interface ExtraIncomeTypeMeta {
  type: ExtraIncomeType;
  code: string;
  title: string;
  shortTitle: string;
  defaultExpenseNote: string;
  supportsActual: boolean;
}

export const EXTRA_INCOME_TYPES: readonly ExtraIncomeTypeMeta[] = [
  {
    type: '40_2',
    code: '40(2)',
    title: '40(2) ฟรีแลนซ์ / ค่านายหน้า / รับจ้างทั่วไป',
    shortTitle: 'ฟรีแลนซ์ 40(2)',
    defaultExpenseNote: 'รวมเพดานหักค่าใช้จ่ายเหมา 50% ไม่เกิน 100,000 บาท กับ 40(1)',
    supportsActual: false,
  },
  {
    type: '40_3',
    code: '40(3)',
    title: '40(3) ค่าลิขสิทธิ์ / กู๊ดวิลล์ / แฟรนไชส์',
    shortTitle: 'ลิขสิทธิ์ 40(3)',
    defaultExpenseNote: 'หักเหมา 50% ไม่เกิน 100,000 บาท หรือตามจริง',
    supportsActual: true,
  },
  {
    type: '40_4',
    code: '40(4)',
    title: '40(4) เงินปันผล / ดอกเบี้ย / กำไรการลงทุน',
    shortTitle: 'ปันผล/ดอกเบี้ย 40(4)',
    defaultExpenseNote: 'หักค่าใช้จ่ายไม่ได้ (0%) — เลือกใช้ Final Tax ได้หากไม่นำมารวมคำนวณ',
    supportsActual: false,
  },
  {
    type: '40_5',
    code: '40(5)',
    title: '40(5) ค่าเช่าทรัพย์สิน / อสังหาริมทรัพย์',
    shortTitle: 'ค่าเช่า 40(5)',
    defaultExpenseNote: 'หักเหมา 10%–30% ตามประเภททรัพย์สิน หรือตามจริง',
    supportsActual: true,
  },
  {
    type: '40_6',
    code: '40(6)',
    title: '40(6) วิชาชีพอิสระ (แพทย์ / วิศวกร / บัญชี ฯลฯ)',
    shortTitle: 'วิชาชีพอิสระ 40(6)',
    defaultExpenseNote: 'หักเหมา 60% (การแพทย์) หรือ 30% (วิชาชีพอื่น) หรือตามจริง',
    supportsActual: true,
  },
  {
    type: '40_7',
    code: '40(7)',
    title: '40(7) รับเหมาที่จัดหาสัมภาระด้วย',
    shortTitle: 'รับเหมา 40(7)',
    defaultExpenseNote: 'หักเหมา 60% หรือตามจริง',
    supportsActual: true,
  },
  {
    type: '40_8',
    code: '40(8)',
    title: '40(8) ธุรกิจ / ค้าขายออนไลน์ / รายได้อื่น ๆ',
    shortTitle: 'ธุรกิจ/ค้าขาย 40(8)',
    defaultExpenseNote: 'หักเหมา 60% (เฉพาะ 43 ประเภทตามกฎหมาย) หรือตามจริง',
    supportsActual: true,
  },
] as const;

export const EXTRA_INCOME_TYPE_MAP: Record<ExtraIncomeType, ExtraIncomeTypeMeta> =
  EXTRA_INCOME_TYPES.reduce(
    (acc, item) => {
      acc[item.type] = item;
      return acc;
    },
    {} as Record<ExtraIncomeType, ExtraIncomeTypeMeta>,
  );

export function createEmptyTaxInput(): TaxInput {
  return {
    incomeMode: 'monthly',
    monthlySalary: 0,
    bonus: 0,
    annual40_1: 0,
    incomeStreams: [],
    deductions: {
      hasSpouse: false,
      childFirstCount: 0,
      childSecondPlusCount: 0,
      parentCount: 0,
      disabledCareCount: 0,
      maternity: 0,
      sso: 0,
      life: 0,
      health: 0,
      parentHealth: 0,
      pvd: 0,
      gpf: 0,
      rmf: 0,
      annuity: 0,
      nsf: 0,
      thaiEsgNew: 0,
      thaiEsgxSwitch: 0,
      solar: 0,
      homeInterest: 0,
      politicalDonation: 0,
      donationEdu: 0,
      donationGeneral: 0,
    },
    withholdingTax: 0,
    pnd94TaxPaid: 0,
    thaiDividendGross: 0,
    thaiDividendCorporateRate: TAX_CAPS_2569.defaultDividendCorporateRate,
    includeDividendInCalc: false,
    foreignIncomeThb: 0,
    foreignTaxPaidThb: 0,
    spouseFilingMode: 'separate',
    spouse40_1: 0,
    spouseOther: 0,
    spouseWht: 0,
    spouseDeductions: 0,
    ssoMonthsWorked: 12,
    ltfSwitched2568: 0,
  };
}

export const TAX_PRESETS_2569: readonly TaxPreset[] = [
  {
    id: 'starter',
    name: 'พนักงานเริ่มต้น',
    badge: '30,000/ด.',
    description: 'เงินเดือน 30,000 บาท + โบนัส 1 เดือน ประกันสังคมเต็มเพดานปี 2569',
    input: {
      incomeMode: 'monthly',
      monthlySalary: 30_000,
      bonus: 30_000,
      annual40_1: 390_000,
      incomeStreams: [],
      deductions: {
        hasSpouse: false,
        childFirstCount: 0,
        childSecondPlusCount: 0,
        parentCount: 0,
        disabledCareCount: 0,
        maternity: 0,
        sso: 10_500,
        life: 20_000,
        health: 0,
        parentHealth: 0,
        pvd: 10_800,
        gpf: 0,
        rmf: 0,
        annuity: 0,
        nsf: 0,
        thaiEsgNew: 15_000,
        thaiEsgxSwitch: 0,
        solar: 0,
        homeInterest: 0,
        politicalDonation: 0,
        donationEdu: 2_000,
        donationGeneral: 1_000,
      },
      withholdingTax: 6_000,
    },
  },
  {
    id: 'mid-career',
    name: 'มนุษย์เงินเดือนระดับกลาง',
    badge: '60,000/ด.',
    description: 'เงินเดือน 60,000 + โบนัส 2 เดือน มีประกันสุขภาพ กองทุนสำรอง และดอกเบี้ยบ้าน',
    input: {
      incomeMode: 'monthly',
      monthlySalary: 60_000,
      bonus: 120_000,
      annual40_1: 840_000,
      incomeStreams: [],
      deductions: {
        hasSpouse: false,
        childFirstCount: 0,
        childSecondPlusCount: 0,
        parentCount: 1,
        disabledCareCount: 0,
        maternity: 0,
        sso: 10_500,
        life: 50_000,
        health: 20_000,
        parentHealth: 10_000,
        pvd: 36_000,
        gpf: 0,
        rmf: 30_000,
        annuity: 0,
        nsf: 0,
        thaiEsgNew: 50_000,
        thaiEsgxSwitch: 0,
        solar: 0,
        homeInterest: 65_000,
        politicalDonation: 0,
        donationEdu: 5_000,
        donationGeneral: 2_000,
      },
      withholdingTax: 36_000,
    },
  },
  {
    id: 'high-earner-freelance',
    name: 'รายได้สูง + ฟรีแลนซ์/ธุรกิจ',
    badge: '120k + เสริม',
    description: 'เงินเดือน 120,000 + ฟรีแลนซ์ 40(2) + ค้าขายออนไลน์ 40(8) ยื่น ภ.ง.ด.90',
    input: {
      incomeMode: 'monthly',
      monthlySalary: 120_000,
      bonus: 240_000,
      annual40_1: 1_680_000,
      incomeStreams: [
        {
          id: 'preset-stream-40-2',
          type: '40_2',
          label: 'ที่ปรึกษาและงานบรรยายพิเศษ',
          amount: 240_000,
          expenseMode: 'standard',
          actualExpense: 0,
        },
        {
          id: 'preset-stream-40-8',
          type: '40_8',
          label: 'ขายสินค้าออนไลน์',
          amount: 450_000,
          expenseMode: 'standard',
          actualExpense: 0,
        },
      ],
      deductions: {
        hasSpouse: false,
        childFirstCount: 1,
        childSecondPlusCount: 0,
        parentCount: 2,
        disabledCareCount: 0,
        maternity: 0,
        sso: 10_500,
        life: 75_000,
        health: 25_000,
        parentHealth: 15_000,
        pvd: 120_000,
        gpf: 0,
        rmf: 180_000,
        annuity: 100_000,
        nsf: 0,
        thaiEsgNew: 200_000,
        thaiEsgxSwitch: 50_000,
        solar: 150_000,
        homeInterest: 95_000,
        politicalDonation: 10_000,
        donationEdu: 20_000,
        donationGeneral: 5_000,
      },
      withholdingTax: 195_000,
    },
  },
] as const;

export const DEFAULT_TAX_INPUT: TaxInput = createEmptyTaxInput();

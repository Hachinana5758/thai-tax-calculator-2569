export type IncomeEntryMode = 'monthly' | 'annual';

export type ExtraIncomeType =
  | '40_2'
  | '40_3'
  | '40_4'
  | '40_5'
  | '40_6'
  | '40_7'
  | '40_8';

export type RentalSubType = 'building' | 'agri_land' | 'other_land' | 'other';
export type LiberalSubType = 'medical' | 'other';
export type ExpenseMode = 'standard' | 'actual';

export interface IncomeStream {
  id: string;
  type: ExtraIncomeType;
  label: string;
  amount: number;
  expenseMode: ExpenseMode;
  actualExpense: number;
  rentalSubType?: RentalSubType;
  liberalSubType?: LiberalSubType;
}

export interface DeductionInput {
  // Personal & Family
  hasSpouse: boolean;
  childFirstCount: number;
  childSecondPlusCount: number;
  parentCount: number;
  disabledCareCount: number;
  maternity: number;

  // Social Security & Insurance
  sso: number;
  life: number;
  health: number;
  parentHealth: number;

  // Retirement (shared 500,000 THB cap)
  pvd: number;
  gpf: number;
  rmf: number;
  annuity: number;
  nsf: number;

  // Thai ESG / ESGX (2569 rules)
  thaiEsgNew: number;
  thaiEsgxSwitch: number;

  // Green & Home
  solar: number;
  solarEligibility?: SolarEligibility;
  homeInterest: number;

  // Donations
  politicalDonation: number;
  donationEdu: number;
  donationGeneral: number;
}

export type SolarEligibility = 'eligible' | 'subsidy' | 'ineligible';

export type SpouseFilingMode = 'separate' | 'joint_all' | 'joint_non_40_1';

export interface TaxInput {
  incomeMode: IncomeEntryMode;
  monthlySalary: number;
  bonus: number;
  annual40_1: number;
  incomeStreams: IncomeStream[];
  deductions: DeductionInput;
  withholdingTax: number;

  // ภ.ง.ด.94 half-year tax paid credit
  pnd94TaxPaid?: number;

  // Thai Dividend Tax Credit (§47 ทวิ)
  thaiDividendGross?: number;
  thaiDividendCorporateRate?: number;
  includeDividendInCalc?: boolean;

  // Foreign-source income & DTA Foreign Tax Credit
  foreignIncomeThb?: number;
  foreignTaxPaidThb?: number;

  // Spouse Filing Mode comparison
  spouseFilingMode?: SpouseFilingMode;
  spouse40_1?: number;
  spouseOther?: number;
  spouseWht?: number;
  spouseDeductions?: number;

  // Helper inputs
  ssoMonthsWorked?: number;
  ltfSwitched2568?: number;
}

export type TaxFormType = 'ภ.ง.ด.91' | 'ภ.ง.ด.90';
export type BalanceStatus = 'refund' | 'pay' | 'even';

export interface StreamCalculationResult {
  id: string;
  type: ExtraIncomeType;
  label: string;
  amount: number;
  expenseMode: ExpenseMode;
  expense: number;
  netAfterExpense: number;
  expenseNote: string;
  includedInCombined40_1_2: boolean;
}

export interface DeductionBreakdown {
  // Personal & Family
  personal: number;
  spouse: number;
  childFirst: number;
  childSecondPlus: number;
  parents: number;
  disabledCare: number;
  maternity: number;
  familyTotal: number;

  // Protection & Health
  sso: number;
  lifeRawUsed: number;
  healthUsed: number;
  lifeHealthBeforeAnnuity: number;
  lifeHealthGap: number;
  annuityToLifeGap: number;
  lifeHealthTotal: number;
  parentHealth: number;

  // Retirement (500,000 combined cap)
  pvdCap: number;
  pvdUsed: number;
  gpfCap: number;
  gpfUsed: number;
  rmfCap: number;
  rmfUsed: number;
  annuityRemCap: number;
  annuityToRetirement: number;
  nsfUsed: number;
  retirementRawTotal: number;
  retirementTotal: number;

  // ESG / ESGX
  thaiEsgNewCap: number;
  thaiEsgNewUsed: number;
  thaiEsgxSwitchUsed: number;
  esgTotal: number;

  // Green & Home
  solar: number;
  homeInterest: number;

  // Political Party (before 10% donation base)
  politicalDonation: number;

  // Totals before e-Donation
  allOtherDeductions: number;
  beforeDonationNet: number;

  // e-Donation
  donationEduWeighted: number;
  donationGeneralWeighted: number;
  donationRawWeighted: number;
  donationCap: number;
  donationUsed: number;

  totalDeductions: number;
}

export interface BracketRow {
  index: number;
  min: number;
  max: number | null;
  label: string;
  rate: number;
  taxableInBand: number;
  tax: number;
  cumulativeTax: number;
  isCurrent: boolean;
}

export interface CapProgressItem {
  id: string;
  label: string;
  category: 'protection' | 'retirement' | 'esg' | 'green' | 'donation';
  used: number;
  limit: number;
  remaining: number;
  percent: number;
  note?: string;
}

export interface SpouseComparisonOption {
  mode: SpouseFilingMode;
  label: string;
  totalTax: number;
  taxpayerTax: number;
  spouseTax: number;
  savingsVsSeparate: number;
  recommended: boolean;
}

export interface SpouseJointComparison {
  activeMode: SpouseFilingMode;
  hasSpouseIncome: boolean;
  separate: SpouseComparisonOption;
  jointAll: SpouseComparisonOption;
  jointNon40_1: SpouseComparisonOption;
  recommendedMode: SpouseFilingMode;
  bestTotalTax: number;
  maxSavingsVsSeparate: number;
}

export interface TaxResult {
  formType: TaxFormType;

  // Income aggregation
  gross40_1: number;
  gross40_2: number;
  otherNon40_1Gross: number;
  non40_1Gross: number;
  totalGross: number;

  // Expense breakdown
  combined40_1_2Gross: number;
  combined40_1_2Expense: number;
  otherStreamsExpense: number;
  totalExpense: number;
  streamResults: StreamCalculationResult[];

  // Deductions
  deductions: DeductionBreakdown;

  // Taxable net income
  netIncome: number;

  // Method 1 (progressive brackets)
  brackets: BracketRow[];
  method1Tax: number;
  marginalRate: number;
  amountToNextLowerBracket: number;

  // Method 2 (0.5% non-40(1) minimum tax)
  method2Eligible: boolean;
  method2Raw: number;
  method2ThresholdExceeded: boolean;
  method2Applies: boolean;
  method2Reason: string;

  // Final tax, credits & WHT balance
  taxBeforeCredits: number;
  taxPayable: number;
  effectiveRate: number;
  withholdingTax: number;
  pnd94TaxPaid: number;

  // Thai Dividend Tax Credit (§47 ทวิ)
  includeDividendInCalc: boolean;
  thaiDividendGross: number;
  thaiDividendCorporateRate: number;
  dividendGrossUp: number;
  dividendTaxCredit: number;
  dividendTaxCreditPotential: number;

  // Foreign-source income & DTA Foreign Tax Credit
  foreignIncomeThb: number;
  foreignTaxPaidThb: number;
  thaiTaxAttributableToForeignIncome: number;
  foreignTaxCredit: number;

  totalTaxCredits: number;
  balance: number; // taxPayable - totalTaxCredits (< 0 = refund, > 0 = pay, 0 = even)
  balanceStatus: BalanceStatus;
  netIncomeAfterTax: number;
  monthlyNetAfterTax: number;

  // Spouse filing comparison (non-null when spouse has income or joint mode selected)
  jointComparison: SpouseJointComparison | null;

  // UI progress bars
  capProgress: CapProgressItem[];
}

export interface SimulatorDeltas {
  thaiEsgNew?: number;
  rmf?: number;
  annuity?: number;
  life?: number;
  health?: number;
  solar?: number;
  donationEdu?: number;
  donationGeneral?: number;
}

export interface SimulationResult {
  before: TaxResult;
  after: TaxResult;
  simulatedInput: TaxInput;
  taxSaved: number;
  effectiveSavingsPct: number;
}

export interface SavingOpportunity {
  id: string;
  title: string;
  description: string;
  remainingRoom: number;
  estimatedTaxSaved: number;
  multiplier: number;
  priority: 'high' | 'medium' | 'low';
  category: 'protection' | 'retirement' | 'esg' | 'green' | 'donation';
}

export interface TaxPreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  input: TaxInput;
}

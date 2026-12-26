import {
  LIBERAL_EXPENSE_RATES,
  RENTAL_EXPENSE_RATES,
  TAX_BRACKETS_2569,
  TAX_CAPS_2569,
} from '../constants/taxRules2569';
import type {
  BalanceStatus,
  BracketRow,
  CapProgressItem,
  DeductionBreakdown,
  SavingOpportunity,
  SimulationResult,
  SimulatorDeltas,
  StreamCalculationResult,
  TaxInput,
  TaxResult,
} from '../types/tax';
import { clamp, safeNonNegative, safeNonNegativeInt } from './format';

/**
 * Suggested annual Social Security (Section 33) contribution for Tax Year 2569.
 * Max wage base 17,500 THB/month * 5% * 12 = 10,500 THB/year.
 */
export function suggestSsoAnnual(monthlySalary: number): number {
  const safeMonthly = safeNonNegative(monthlySalary);
  return Math.min(
    TAX_CAPS_2569.ssoMaxAnnual,
    Math.round(safeMonthly * TAX_CAPS_2569.ssoRate * 12),
  );
}

function makeCapItem(
  id: string,
  label: string,
  category: CapProgressItem['category'],
  used: number,
  limit: number,
  note?: string,
): CapProgressItem {
  const safeLimit = Math.max(0, limit);
  const safeUsed = clamp(used, 0, safeLimit);
  const remaining = Math.max(0, safeLimit - safeUsed);
  const percent = safeLimit > 0 ? clamp((safeUsed / safeLimit) * 100, 0, 100) : 0;
  return { id, label, category, used: safeUsed, limit: safeLimit, remaining, percent, note };
}

/**
 * Pure deterministic Thai Personal Income Tax Engine for Tax Year 2569 (2026).
 * Zero DOM dependencies. Handles ภ.ง.ด.91 / ภ.ง.ด.90, Method 1 & Method 2 (0.5%).
 */
export function calculateThaiTax2569(input: TaxInput): TaxResult {
  // Step A: Aggregate gross income
  const gross40_1 =
    input.incomeMode === 'monthly'
      ? safeNonNegative(input.monthlySalary) * 12 + safeNonNegative(input.bonus)
      : safeNonNegative(input.annual40_1);

  let gross40_2 = 0;
  let otherNon40_1Gross = 0;
  let otherStreamsExpense = 0;
  let remaining40_3StandardCap: number = TAX_CAPS_2569.expense40_3Max;
  const streamResults: StreamCalculationResult[] = [];

  for (const stream of input.incomeStreams ?? []) {
    const amount = safeNonNegative(stream.amount);
    if (stream.type === '40_2') {
      gross40_2 += amount;
      streamResults.push({
        id: stream.id,
        type: stream.type,
        label: stream.label,
        amount,
        expenseMode: 'standard',
        expense: 0, // Accounted inside combined 40(1)+40(2) cap
        netAfterExpense: amount,
        expenseNote: 'รวมในเพดานหักค่าใช้จ่ายเหมา 50% สูงสุด 100,000 บาท ร่วมกับ 40(1)',
        includedInCombined40_1_2: true,
      });
      continue;
    }

    otherNon40_1Gross += amount;
    let expense = 0;
    let expenseMode = stream.expenseMode;
    let expenseNote = '';

    if (stream.type === '40_4') {
      expense = 0;
      expenseMode = 'standard';
      expenseNote = 'หักค่าใช้จ่ายไม่ได้ (0%)';
    } else if (expenseMode === 'actual') {
      expense = clamp(safeNonNegative(stream.actualExpense), 0, amount);
      expenseNote = 'หักค่าใช้จ่ายตามจริง (ไม่เกินรายได้รายการนี้)';
    } else {
      switch (stream.type) {
        case '40_3': {
          const raw40_3 = amount * TAX_CAPS_2569.expense40_3Rate;
          expense = Math.min(remaining40_3StandardCap, raw40_3);
          remaining40_3StandardCap = Math.max(0, remaining40_3StandardCap - expense);
          expenseNote = 'หักเหมา 50% รวมทุกแหล่ง 40(3) ไม่เกิน 100,000 บาท';
          break;
        }
        case '40_5': {
          const sub = stream.rentalSubType ?? 'building';
          const meta = RENTAL_EXPENSE_RATES[sub] ?? RENTAL_EXPENSE_RATES.building;
          expense = amount * meta.rate;
          expenseNote = `หักเหมา ${Math.round(meta.rate * 100)}% (${meta.label.split(' (')[0]})`;
          break;
        }
        case '40_6': {
          const sub = stream.liberalSubType ?? 'other';
          const meta = LIBERAL_EXPENSE_RATES[sub] ?? LIBERAL_EXPENSE_RATES.other;
          expense = amount * meta.rate;
          expenseNote = `หักเหมา ${Math.round(meta.rate * 100)}% (${meta.label.split(' (')[0]})`;
          break;
        }
        case '40_7': {
          expense = amount * TAX_CAPS_2569.expense40_7Rate;
          expenseNote = 'หักเหมา 60% (รับเหมาจัดหาสัมภาระ)';
          break;
        }
        case '40_8': {
          expense = amount * TAX_CAPS_2569.expense40_8Rate;
          expenseNote = 'หักเหมา 60% (เฉพาะ 43 ประเภทตามกฎหมาย)';
          break;
        }
      }
    }

    otherStreamsExpense += expense;
    streamResults.push({
      id: stream.id,
      type: stream.type,
      label: stream.label,
      amount,
      expenseMode,
      expense,
      netAfterExpense: Math.max(0, amount - expense),
      expenseNote,
      includedInCombined40_1_2: false,
    });
  }

  const non40_1Gross = gross40_2 + otherNon40_1Gross;
  const totalGross = gross40_1 + non40_1Gross;
  const formType = non40_1Gross === 0 ? 'ภ.ง.ด.91' : 'ภ.ง.ด.90';

  // Step B: Expenses
  const combined40_1_2Gross = gross40_1 + gross40_2;
  const combined40_1_2Expense = Math.min(
    TAX_CAPS_2569.expense40_1_2Max,
    combined40_1_2Gross * TAX_CAPS_2569.expense40_1_2Rate,
  );
  const totalExpense = combined40_1_2Expense + otherStreamsExpense;

  // Step C: Allowances & Deductions
  const d = input.deductions;
  const personal = TAX_CAPS_2569.personal;
  const spouse = d.hasSpouse ? TAX_CAPS_2569.spouse : 0;
  const childFirst = safeNonNegativeInt(d.childFirstCount) * TAX_CAPS_2569.childFirst;
  const childSecondPlus =
    safeNonNegativeInt(d.childSecondPlusCount) * TAX_CAPS_2569.childSecondPlus;
  const parents =
    safeNonNegativeInt(d.parentCount, TAX_CAPS_2569.parentMaxCount) * TAX_CAPS_2569.parentEach;
  const disabledCare =
    safeNonNegativeInt(d.disabledCareCount) * TAX_CAPS_2569.disabledCareEach;
  const maternity = Math.min(TAX_CAPS_2569.maternityMax, safeNonNegative(d.maternity));
  const familyTotal =
    personal + spouse + childFirst + childSecondPlus + parents + disabledCare + maternity;

  // Protection & Health
  const sso = Math.min(TAX_CAPS_2569.ssoMaxAnnual, safeNonNegative(d.sso));
  const healthUsed = Math.min(TAX_CAPS_2569.healthMax, safeNonNegative(d.health));
  const lifeRawUsed = Math.min(TAX_CAPS_2569.lifeMax, safeNonNegative(d.life));
  const lifeHealthBeforeAnnuity = Math.min(
    TAX_CAPS_2569.lifeHealthCombinedMax,
    lifeRawUsed + healthUsed,
  );
  const lifeHealthGap = Math.max(0, TAX_CAPS_2569.lifeHealthCombinedMax - lifeHealthBeforeAnnuity);

  // Annuity overflow: fills unused portion of Life+Health 100,000 THB cap first
  const annuityInput = safeNonNegative(d.annuity);
  const annuityToLifeGap = Math.min(lifeHealthGap, annuityInput);
  const lifeHealthTotal = lifeHealthBeforeAnnuity + annuityToLifeGap;
  const parentHealth = Math.min(TAX_CAPS_2569.parentHealthMax, safeNonNegative(d.parentHealth));

  // Retirement combined cap: 500,000 THB
  // PVD & GPF use 40(1) wages base; RMF & Annuity remainder use total assessable income (totalGross)
  const pvdCap = gross40_1 * TAX_CAPS_2569.pvdWageRate;
  const pvdUsed = Math.min(pvdCap, safeNonNegative(d.pvd));
  const gpfCap = gross40_1 * TAX_CAPS_2569.gpfWageRate;
  const gpfUsed = Math.min(gpfCap, safeNonNegative(d.gpf));
  const rmfCap = totalGross * TAX_CAPS_2569.rmfIncomeRate;
  const rmfUsed = Math.min(rmfCap, safeNonNegative(d.rmf));
  const annuityRemInput = Math.max(0, annuityInput - annuityToLifeGap);
  const annuityRemCap = Math.min(
    TAX_CAPS_2569.annuityMax,
    totalGross * TAX_CAPS_2569.annuityIncomeRate,
  );
  const annuityToRetirement = Math.min(annuityRemCap, annuityRemInput);
  const nsfUsed = Math.min(TAX_CAPS_2569.nsfMax, safeNonNegative(d.nsf));

  const retirementRawTotal = pvdUsed + gpfUsed + rmfUsed + annuityToRetirement + nsfUsed;
  const retirementTotal = Math.min(TAX_CAPS_2569.retirementCombinedMax, retirementRawTotal);

  // Thai ESG / ESGX (2569): separate from 500,000 THB retirement cap
  const thaiEsgNewCap = Math.min(
    TAX_CAPS_2569.thaiEsgNewMax,
    totalGross * TAX_CAPS_2569.thaiEsgNewIncomeRate,
  );
  const thaiEsgNewUsed = Math.min(thaiEsgNewCap, safeNonNegative(d.thaiEsgNew));
  const thaiEsgxSwitchUsed = Math.min(
    TAX_CAPS_2569.thaiEsgxSwitchMax,
    safeNonNegative(d.thaiEsgxSwitch),
  );
  const esgTotal = thaiEsgNewUsed + thaiEsgxSwitchUsed;

  // Green & Home
  const solar = Math.min(TAX_CAPS_2569.solarMax, safeNonNegative(d.solar));
  const homeInterest = Math.min(TAX_CAPS_2569.homeInterestMax, safeNonNegative(d.homeInterest));

  // Political Party donation (deducted BEFORE e-Donation 10% base, outside the 10% cap)
  const politicalDonation = Math.min(
    TAX_CAPS_2569.politicalDonationMax,
    safeNonNegative(d.politicalDonation),
  );

  // Step D: e-Donation (2x edu/sport/public hospital + 1x general <= 10% of beforeDonationNet)
  const allOtherDeductions =
    familyTotal +
    sso +
    lifeHealthTotal +
    parentHealth +
    retirementTotal +
    esgTotal +
    solar +
    homeInterest +
    politicalDonation;

  const beforeDonationNet = Math.max(0, totalGross - totalExpense - allOtherDeductions);
  const donationEduWeighted =
    safeNonNegative(d.donationEdu) * TAX_CAPS_2569.donationEduMultiplier;
  const donationGeneralWeighted =
    safeNonNegative(d.donationGeneral) * TAX_CAPS_2569.donationGeneralMultiplier;
  const donationRawWeighted = donationEduWeighted + donationGeneralWeighted;
  // Separate sequential caps per Thai Revenue Department ภ.ง.ด.90/91:
  // 1) 2x donation (education/sport/public hospital) <= 10% of beforeDonationNet
  // 2) 1x general donation <= 10% of remaining net income after 2x donation
  const donationEduCap = beforeDonationNet * TAX_CAPS_2569.donationNetIncomeRate;
  const donationEduUsed = Math.min(donationEduCap, donationEduWeighted);
  const afterEduDonationNet = Math.max(0, beforeDonationNet - donationEduUsed);
  const donationGeneralCap = afterEduDonationNet * TAX_CAPS_2569.donationNetIncomeRate;
  const donationGeneralUsed = Math.min(donationGeneralCap, donationGeneralWeighted);
  const donationCap = donationEduCap;
  const donationUsed = donationEduUsed + donationGeneralUsed;

  const totalDeductions = allOtherDeductions + donationUsed;

  const deductionBreakdown: DeductionBreakdown = {
    personal,
    spouse,
    childFirst,
    childSecondPlus,
    parents,
    disabledCare,
    maternity,
    familyTotal,
    sso,
    lifeRawUsed,
    healthUsed,
    lifeHealthBeforeAnnuity,
    lifeHealthGap,
    annuityToLifeGap,
    lifeHealthTotal,
    parentHealth,
    pvdCap,
    pvdUsed,
    gpfCap,
    gpfUsed,
    rmfCap,
    rmfUsed,
    annuityRemCap,
    annuityToRetirement,
    nsfUsed,
    retirementRawTotal,
    retirementTotal,
    thaiEsgNewCap,
    thaiEsgNewUsed,
    thaiEsgxSwitchUsed,
    esgTotal,
    solar,
    homeInterest,
    politicalDonation,
    allOtherDeductions,
    beforeDonationNet,
    donationEduWeighted,
    donationGeneralWeighted,
    donationRawWeighted,
    donationCap,
    donationUsed,
    totalDeductions,
  };

  // Step E: Net Income & Progressive Tax Brackets (Method 1)
  const netIncome = Math.max(0, beforeDonationNet - donationUsed);

  let cumulativeTax = 0;
  let marginalRate = 0;
  let amountToNextLowerBracket = 0;

  const brackets: BracketRow[] = TAX_BRACKETS_2569.map((b, index) => {
    const upper = b.max ?? Infinity;
    const taxableInBand = Math.max(0, Math.min(netIncome, upper) - b.min);
    const tax = taxableInBand * b.rate;
    cumulativeTax += tax;

    const isCurrent =
      netIncome === 0
        ? index === 0
        : netIncome > b.min && (b.max === null || netIncome <= b.max);

    if (isCurrent) {
      marginalRate = b.rate;
      amountToNextLowerBracket = index === 0 ? 0 : netIncome - b.min;
    }

    return {
      index,
      min: b.min,
      max: b.max,
      label: b.label,
      rate: b.rate,
      taxableInBand,
      tax,
      cumulativeTax,
      isCurrent,
    };
  });

  const method1Tax = cumulativeTax;

  // Step F: Method 2 (0.5% on non-40(1) gross income)
  const method2Eligible = non40_1Gross >= TAX_CAPS_2569.method2MinNon40_1;
  const method2Raw = method2Eligible ? non40_1Gross * TAX_CAPS_2569.method2Rate : 0;
  const method2ThresholdExceeded = method2Raw > TAX_CAPS_2569.method2MinTaxThreshold;
  const method2Applies =
    method2Eligible && method2ThresholdExceeded && method2Raw > method1Tax;

  let method2Reason = 'ไม่มีรายได้ประเภทอื่นนอกจาก 40(1) จึงใช้วิธีที่ 1 (ภ.ง.ด.91)';
  if (non40_1Gross > 0 && !method2Eligible) {
    method2Reason = 'รายได้นอกจาก 40(1) ไม่ถึง 120,000 บาท ได้รับยกเว้นไม่ต้องคำนวณวิธีที่ 2';
  } else if (method2Eligible && !method2ThresholdExceeded) {
    method2Reason =
      'ภาษีวิธีที่ 2 (0.5% ของรายได้นอกจาก 40(1)) ไม่เกิน 5,000 บาท ได้รับยกเว้นตามกฎหมาย';
  } else if (method2Eligible && method2ThresholdExceeded && !method2Applies) {
    method2Reason = 'ภาษีวิธีที่ 1 สูงกว่าหรือเท่ากับวิธีที่ 2 จึงชำระตามวิธีที่ 1';
  } else if (method2Applies) {
    method2Reason =
      'ภาษีวิธีที่ 2 (0.5%) เกิน 5,000 บาท และสูงกว่าวิธีที่ 1 จึงต้องชำระตามวิธีที่ 2';
  }

  const taxPayable = method2Applies ? method2Raw : method1Tax;
  const effectiveRate = totalGross > 0 ? taxPayable / totalGross : 0;

  // Step G: Withholding Tax & Balance
  const withholdingTax = safeNonNegative(input.withholdingTax);
  const balance = taxPayable - withholdingTax;
  const balanceStatus: BalanceStatus =
    Math.abs(balance) < 0.005 ? 'even' : balance < 0 ? 'refund' : 'pay';
  const netIncomeAfterTax = totalGross - taxPayable;
  const monthlyNetAfterTax = netIncomeAfterTax / 12;

  // Live deduction cap progress bars for UI
  const capProgress: CapProgressItem[] = [
    makeCapItem(
      'sso',
      'ประกันสังคม (ปี 2569)',
      'protection',
      sso,
      TAX_CAPS_2569.ssoMaxAnnual,
      'มาตรา 33 สูงสุด 10,500 บาท/ปี',
    ),
    makeCapItem(
      'life-health',
      'ประกันชีวิต + สุขภาพ (+ บำนาญส่วนเติมเต็ม)',
      'protection',
      lifeHealthTotal,
      TAX_CAPS_2569.lifeHealthCombinedMax,
      annuityToLifeGap > 0
        ? `ดึงเบี้ยบำนาญมาเติมเต็ม ฿${Math.round(annuityToLifeGap).toLocaleString('th-TH')}`
        : 'สุขภาพสูงสุด 25,000 บาท',
    ),
    makeCapItem(
      'health',
      'เบี้ยประกันสุขภาพตนเอง (เพดานย่อย)',
      'protection',
      healthUsed,
      TAX_CAPS_2569.healthMax,
      'รวมในเพดาน 100,000 บาทกับประกันชีวิต',
    ),
    makeCapItem(
      'parent-health',
      'เบี้ยประกันสุขภาพบิดามารดา',
      'protection',
      parentHealth,
      TAX_CAPS_2569.parentHealthMax,
    ),
    makeCapItem(
      'retirement',
      'กลุ่มเกษียณรวม (PVD/GPF/RMF/บำนาญ/กอช.)',
      'retirement',
      retirementTotal,
      TAX_CAPS_2569.retirementCombinedMax,
      retirementRawTotal > TAX_CAPS_2569.retirementCombinedMax
        ? 'เกินเพดาน 500,000 บาท (ระบบจำกัดให้ตามสิทธิ์)'
        : 'เพดานรวม 500,000 บาท',
    ),
    makeCapItem(
      'thai-esg-new',
      'Thai ESG / ESGX (ซื้อใหม่ปี 2569)',
      'esg',
      thaiEsgNewUsed,
      thaiEsgNewCap,
      'สูงสุด 30% ของเงินได้พึงประเมิน ไม่เกิน 300,000 บาท',
    ),
    makeCapItem(
      'thai-esgx-switch',
      'Thai ESGX (สับเปลี่ยนจาก LTF ปี 2568)',
      'esg',
      thaiEsgxSwitchUsed,
      TAX_CAPS_2569.thaiEsgxSwitchMax,
      'แยกจากวงเงินซื้อใหม่ 300,000 บาท',
    ),
    makeCapItem(
      'solar',
      'โซลาร์รูฟท็อป (Solar Rooftop 2569)',
      'green',
      solar,
      TAX_CAPS_2569.solarMax,
      'On-Grid ≤ 10 kWp ต้องมี e-Tax Invoice',
    ),
    makeCapItem(
      'home-interest',
      'ดอกเบี้ยกู้ยืมเพื่อที่อยู่อาศัย',
      'green',
      homeInterest,
      TAX_CAPS_2569.homeInterestMax,
    ),
    makeCapItem(
      'political',
      'เงินบริจาคพรรคการเมือง',
      'donation',
      politicalDonation,
      TAX_CAPS_2569.politicalDonationMax,
      'หักแยกนอกเพดาน 10% (e-Donation)',
    ),
    makeCapItem(
      'edonation',
      'e-Donation (2 เท่า + ทั่วไป)',
      'donation',
      donationUsed,
      donationCap,
      'สูงสุด 10% ของเงินได้สุทธิหลังหักลดหย่อนอื่น',
    ),
  ];

  return {
    formType,
    gross40_1,
    gross40_2,
    otherNon40_1Gross,
    non40_1Gross,
    totalGross,
    combined40_1_2Gross,
    combined40_1_2Expense,
    otherStreamsExpense,
    totalExpense,
    streamResults,
    deductions: deductionBreakdown,
    netIncome,
    brackets,
    method1Tax,
    marginalRate,
    amountToNextLowerBracket,
    method2Eligible,
    method2Raw,
    method2ThresholdExceeded,
    method2Applies,
    method2Reason,
    taxPayable,
    effectiveRate,
    withholdingTax,
    balance,
    balanceStatus,
    netIncomeAfterTax,
    monthlyNetAfterTax,
    capProgress,
  };
}

/**
 * Cap-aware What-If Simulator.
 * Always clones TaxInput, adds deltas to actual input fields, and runs through
 * calculateThaiTax2569() so all statutory caps, annuity overflow, and e-Donation
 * 10% base are enforced identically to the main calculator.
 */
export function simulateAdditionalDeductions(
  input: TaxInput,
  deltas: SimulatorDeltas,
): SimulationResult {
  const before = calculateThaiTax2569(input);
  const simulatedInput: TaxInput = {
    ...input,
    incomeStreams: input.incomeStreams.map((s) => ({ ...s })),
    deductions: {
      ...input.deductions,
      thaiEsgNew: safeNonNegative(input.deductions.thaiEsgNew) + safeNonNegative(deltas.thaiEsgNew),
      rmf: safeNonNegative(input.deductions.rmf) + safeNonNegative(deltas.rmf),
      annuity: safeNonNegative(input.deductions.annuity) + safeNonNegative(deltas.annuity),
      life: safeNonNegative(input.deductions.life) + safeNonNegative(deltas.life),
      health: safeNonNegative(input.deductions.health) + safeNonNegative(deltas.health),
      solar: safeNonNegative(input.deductions.solar) + safeNonNegative(deltas.solar),
      donationEdu:
        safeNonNegative(input.deductions.donationEdu) + safeNonNegative(deltas.donationEdu),
      donationGeneral:
        safeNonNegative(input.deductions.donationGeneral) +
        safeNonNegative(deltas.donationGeneral),
    },
  };

  const after = calculateThaiTax2569(simulatedInput);
  const taxSaved = Math.max(0, before.taxPayable - after.taxPayable);
  const effectiveSavingsPct =
    before.taxPayable > 0 ? taxSaved / before.taxPayable : 0;

  return { before, after, simulatedInput, taxSaved, effectiveSavingsPct };
}

/**
 * Generate ranked tax-saving opportunities based on remaining statutory cap room
 * and the user's current tax calculation.
 */
export function getTaxSavingOpportunities(
  input: TaxInput,
  result: TaxResult,
): SavingOpportunity[] {
  if (result.taxPayable <= 0 || result.method2Applies || result.marginalRate <= 0) {
    return [];
  }

  const d = result.deductions;
  const opportunities: SavingOpportunity[] = [];

  const evalOpportunity = (
    id: string,
    title: string,
    description: string,
    category: SavingOpportunity['category'],
    remainingRoom: number,
    delta: SimulatorDeltas,
    multiplier = 1,
    priority: SavingOpportunity['priority'] = 'medium',
  ) => {
    const cleanRoom = Math.floor(Math.max(0, remainingRoom));
    if (cleanRoom <= 0) return;
    const sim = simulateAdditionalDeductions(input, delta);
    if (sim.taxSaved < 0.5) return;
    opportunities.push({
      id,
      title,
      description,
      remainingRoom: cleanRoom,
      estimatedTaxSaved: sim.taxSaved,
      multiplier,
      priority,
      category,
    });
  };

  // 1. Thai ESG / ESGX new
  const esgRoom = Math.max(0, d.thaiEsgNewCap - d.thaiEsgNewUsed);
  evalOpportunity(
    'opp-thai-esg',
    'Thai ESG / ESGX (ซื้อใหม่ปี 2569)',
    'แยกจากวงเงินเกษียณ 500,000 บาท ถือครอง 5 ปี',
    'esg',
    esgRoom,
    { thaiEsgNew: esgRoom },
    1,
    'high',
  );

  // 2. Retirement room (via RMF)
  const retTotalRoom = Math.max(0, TAX_CAPS_2569.retirementCombinedMax - d.retirementTotal);
  const rmfOwnRoom = Math.max(0, d.rmfCap - d.rmfUsed);
  const rmfActionable = Math.min(retTotalRoom, rmfOwnRoom);
  evalOpportunity(
    'opp-rmf',
    'กองทุน RMF (วงเงินเกษียณรวม 500,000 บาท)',
    'ลดหย่อนได้สูงสุด 30% ของเงินได้พึงประเมิน และรวมกลุ่มเกษียณไม่เกิน 500,000 บาท',
    'retirement',
    rmfActionable,
    { rmf: rmfActionable },
    1,
    'high',
  );

  // 3. Life + Health gap
  const lifeHealthRoom = Math.max(0, TAX_CAPS_2569.lifeHealthCombinedMax - d.lifeHealthTotal);
  evalOpportunity(
    'opp-life',
    'ประกันชีวิต / สุขภาพ / บำนาญเติมเต็มสิทธิ์',
    'เติมเต็มวงเงินประกันชีวิต+สุขภาพ 100,000 บาท (สุขภาพไม่เกิน 25,000 บาท)',
    'protection',
    lifeHealthRoom,
    { life: lifeHealthRoom },
    1,
    'medium',
  );

  // 4. Solar Rooftop 2569
  const solarRoom = Math.max(0, TAX_CAPS_2569.solarMax - d.solar);
  evalOpportunity(
    'opp-solar',
    'โซลาร์รูฟท็อป (สิทธิ์ใหม่ปี 2569)',
    'On-Grid ≤ 10 kWp ต้องมี e-Tax Invoice และได้รับอนุมัติเชื่อมต่อปี 2569',
    'green',
    solarRoom,
    { solar: solarRoom },
    1,
    'medium',
  );

  // 5. e-Donation 2x (Education / Sport / Public Hospital)
  const donRemainingWeighted = Math.max(0, d.donationCap - d.donationUsed);
  const donCashFor2x = Math.floor(donRemainingWeighted / 2);
  evalOpportunity(
    'opp-edonation-2x',
    'e-Donation การศึกษา/กีฬา/โรงพยาบาลรัฐ (2 เท่า)',
    'หักลดหย่อนได้ 2 เท่าของยอดบริจาคจริง รวมไม่เกิน 10% ของเงินได้สุทธิ',
    'donation',
    donCashFor2x,
    { donationEdu: donCashFor2x },
    2,
    'low',
  );

  return opportunities.sort((a, b) => b.estimatedTaxSaved - a.estimatedTaxSaved);
}

import { describe, expect, it } from 'vitest';
import { createEmptyTaxInput, TAX_PRESETS_2569 } from '../constants/taxRules2569';
import {
  calculateEsgxAnnualFromLtf,
  calculateThaiTax2569,
  getTaxSavingOpportunities,
  normalizeTaxInput,
  simulateAdditionalDeductions,
  suggestSsoAnnual,
  suggestSsoAnnualByMonths,
} from '../utils/taxEngine';

describe('calculateThaiTax2569 — authoritative 2569 rules & edge cases', () => {
  it('1. handles zero income without NaN or division by zero and recommends ภ.ง.ด.91', () => {
    const input = createEmptyTaxInput();
    const res = calculateThaiTax2569(input);

    expect(res.formType).toBe('ภ.ง.ด.91');
    expect(res.totalGross).toBe(0);
    expect(res.totalExpense).toBe(0);
    expect(res.netIncome).toBe(0);
    expect(res.taxPayable).toBe(0);
    expect(res.effectiveRate).toBe(0);
    expect(res.marginalRate).toBe(0);
    expect(Number.isNaN(res.effectiveRate)).toBe(false);
    expect(res.balanceStatus).toBe('even');
  });

  it('2. calculates top 35% bracket correctly for netIncome = 6,000,000', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    // netIncome = gross - 100k expense - 60k personal => gross = 6,160,000
    input.annual40_1 = 6_160_000;
    const res = calculateThaiTax2569(input);

    expect(res.netIncome).toBe(6_000_000);
    expect(res.marginalRate).toBe(0.35);
    // Cumulative tax on first 5M = 1,265,000 + 1M * 0.35 = 1,615,000
    expect(res.method1Tax).toBe(1_615_000);
    expect(res.taxPayable).toBe(1_615_000);
    expect(res.brackets[7].taxableInBand).toBe(1_000_000);
    expect(res.brackets[7].tax).toBe(350_000);
    expect(res.brackets[7].isCurrent).toBe(true);
  });

  it('3. handles exact bracket boundary at netIncome = 150,000 and 150,001', () => {
    const at150k = createEmptyTaxInput();
    at150k.incomeMode = 'annual';
    // expense = 100,000, personal = 60,000 -> gross = 310,000 => net = 150,000
    at150k.annual40_1 = 310_000;
    const res150 = calculateThaiTax2569(at150k);
    expect(res150.netIncome).toBe(150_000);
    expect(res150.method1Tax).toBe(0);
    expect(res150.marginalRate).toBe(0);

    const at150k1 = createEmptyTaxInput();
    at150k1.incomeMode = 'annual';
    at150k1.annual40_1 = 310_001;
    const res150_1 = calculateThaiTax2569(at150k1);
    expect(res150_1.netIncome).toBe(150_001);
    expect(res150_1.method1Tax).toBeCloseTo(0.05, 5);
    expect(res150_1.marginalRate).toBe(0.05);
  });

  it('4. combines 40(1) and 40(2) under a single 50% max 100,000 THB expense cap', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.annual40_1 = 180_000;
    input.incomeStreams.push({
      id: 's1',
      type: '40_2',
      label: 'Freelance',
      amount: 100_000,
      expenseMode: 'standard',
      actualExpense: 0,
    });

    const res = calculateThaiTax2569(input);
    expect(res.formType).toBe('ภ.ง.ด.90');
    expect(res.combined40_1_2Gross).toBe(280_000);
    expect(res.combined40_1_2Expense).toBe(100_000); // NOT 90k + 50k = 140k
    expect(res.totalExpense).toBe(100_000);
  });

  it('5. applies annuity overflow into unused Life+Health 100k gap first', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.annual40_1 = 1_000_000;
    input.deductions.life = 40_000;
    input.deductions.health = 20_000;
    input.deductions.annuity = 100_000;

    const res = calculateThaiTax2569(input);
    expect(res.deductions.lifeHealthBeforeAnnuity).toBe(60_000);
    expect(res.deductions.lifeHealthGap).toBe(40_000);
    expect(res.deductions.annuityToLifeGap).toBe(40_000);
    expect(res.deductions.lifeHealthTotal).toBe(100_000);
    expect(res.deductions.annuityToRetirement).toBe(60_000);
    expect(res.deductions.retirementTotal).toBe(60_000);
  });

  it('6. enforces the 25,000 THB health insurance sub-cap', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.annual40_1 = 800_000;
    input.deductions.life = 20_000;
    input.deductions.health = 40_000;

    const res = calculateThaiTax2569(input);
    expect(res.deductions.healthUsed).toBe(25_000);
    expect(res.deductions.lifeHealthTotal).toBe(45_000);
  });

  it('7. enforces combined 500,000 THB retirement cap across PVD, RMF, Annuity, and NSF', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.annual40_1 = 2_000_000;
    input.deductions.life = 100_000; // fill life+health so annuity goes 100% to retirement
    input.deductions.pvd = 150_000;
    input.deductions.rmf = 300_000;
    input.deductions.annuity = 100_000;
    input.deductions.nsf = 30_000;

    const res = calculateThaiTax2569(input);
    expect(res.deductions.retirementRawTotal).toBe(580_000);
    expect(res.deductions.retirementTotal).toBe(500_000);
  });

  it('8. keeps Thai ESGX switch (50k) separate from Thai ESG/ESGX new (300k) and 500k retirement cap', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.annual40_1 = 1_200_000;
    input.deductions.thaiEsgNew = 300_000;
    input.deductions.thaiEsgxSwitch = 50_000;

    const res = calculateThaiTax2569(input);
    expect(res.deductions.thaiEsgNewCap).toBe(300_000);
    expect(res.deductions.thaiEsgNewUsed).toBe(300_000);
    expect(res.deductions.thaiEsgxSwitchUsed).toBe(50_000);
    expect(res.deductions.esgTotal).toBe(350_000);
    expect(res.deductions.retirementTotal).toBe(0);
  });

  it('9. caps weighted e-Donation at 10% of net income AFTER all other deductions including political party', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    // 370,000 - 100,000 exp - 60,000 personal - 10,000 political = 200,000 beforeDonationNet
    input.annual40_1 = 370_000;
    input.deductions.politicalDonation = 10_000;
    input.deductions.donationEdu = 20_000; // 2x = 40,000 weighted

    const res = calculateThaiTax2569(input);
    expect(res.deductions.politicalDonation).toBe(10_000);
    expect(res.deductions.beforeDonationNet).toBe(200_000);
    expect(res.deductions.donationRawWeighted).toBe(40_000);
    expect(res.deductions.donationCap).toBe(20_000);
    expect(res.deductions.donationUsed).toBe(20_000);
    expect(res.netIncome).toBe(180_000);
  });

  it('10. exempts Method 2 when non-40(1) = 1,000,000 (0.5% = 5,000 THB)', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.incomeStreams.push({
      id: 'm2-exempt',
      type: '40_8',
      label: 'Online shop',
      amount: 1_000_000,
      expenseMode: 'actual',
      actualExpense: 900_000, // net <= 150k so Method 1 tax = 0
    });

    const res = calculateThaiTax2569(input);
    expect(res.formType).toBe('ภ.ง.ด.90');
    expect(res.method1Tax).toBe(0);
    expect(res.method2Eligible).toBe(true);
    expect(res.method2Raw).toBe(5_000);
    expect(res.method2ThresholdExceeded).toBe(false);
    expect(res.method2Applies).toBe(false);
    expect(res.taxPayable).toBe(0);
  });

  it('11. applies Method 2 when non-40(1) = 1,200,000 (0.5% = 6,000 > 5,000 and > Method 1)', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.incomeStreams.push({
      id: 'm2-apply',
      type: '40_8',
      label: 'Online shop',
      amount: 1_200_000,
      expenseMode: 'actual',
      actualExpense: 1_100_000, // net <= 150k so Method 1 tax = 0
    });

    const res = calculateThaiTax2569(input);
    expect(res.method1Tax).toBe(0);
    expect(res.method2Eligible).toBe(true);
    expect(res.method2Raw).toBe(6_000);
    expect(res.method2ThresholdExceeded).toBe(true);
    expect(res.method2Applies).toBe(true);
    expect(res.taxPayable).toBe(6_000);
  });

  it('12. computes refund vs payable WHT balance accurately', () => {
    const refundInput = createEmptyTaxInput();
    refundInput.incomeMode = 'annual';
    // gross = 660,000 - 100,000 exp - 60,000 personal = 500,000 net -> tax = 27,500
    refundInput.annual40_1 = 660_000;
    refundInput.withholdingTax = 34_000;
    const refundRes = calculateThaiTax2569(refundInput);
    expect(refundRes.taxPayable).toBe(27_500);
    expect(refundRes.balance).toBe(-6_500);
    expect(refundRes.balanceStatus).toBe('refund');

    const payInput = { ...refundInput, withholdingTax: 20_000 };
    const payRes = calculateThaiTax2569(payInput);
    expect(payRes.balance).toBe(7_500);
    expect(payRes.balanceStatus).toBe('pay');
  });

  it('14. suggests SSO annual contribution correctly with 2569 cap of 10,500 THB', () => {
    expect(suggestSsoAnnual(15_000)).toBe(9_000);
    expect(suggestSsoAnnual(17_500)).toBe(10_500);
    expect(suggestSsoAnnual(50_000)).toBe(10_500);
    expect(suggestSsoAnnual(-5_000)).toBe(0);
  });

  it('calculates 40(3)–40(8) stream expenses (standard subtypes and clamped actual expense)', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.incomeStreams = [
      { id: 's403', type: '40_3', label: 'Royalty', amount: 300_000, expenseMode: 'standard', actualExpense: 0 },
      { id: 's404', type: '40_4', label: 'Dividend', amount: 50_000, expenseMode: 'actual', actualExpense: 10_000 },
      { id: 's405', type: '40_5', label: 'House rent', amount: 100_000, expenseMode: 'standard', actualExpense: 0, rentalSubType: 'building' },
      { id: 's405l', type: '40_5', label: 'Agri land', amount: 100_000, expenseMode: 'standard', actualExpense: 0, rentalSubType: 'agri_land' },
      { id: 's406m', type: '40_6', label: 'Clinic', amount: 100_000, expenseMode: 'standard', actualExpense: 0, liberalSubType: 'medical' },
      { id: 's406o', type: '40_6', label: 'Law', amount: 100_000, expenseMode: 'standard', actualExpense: 0, liberalSubType: 'other' },
      { id: 's407', type: '40_7', label: 'Contract', amount: 100_000, expenseMode: 'standard', actualExpense: 0 },
      { id: 's408', type: '40_8', label: 'Shop', amount: 100_000, expenseMode: 'actual', actualExpense: 250_000 },
    ];

    const res = calculateThaiTax2569(input);
    const byId = Object.fromEntries(res.streamResults.map((s) => [s.id, s]));

    expect(byId.s403.expense).toBe(100_000); // 50% max 100k
    expect(byId.s404.expense).toBe(0);       // 40(4) always 0%
    expect(byId.s405.expense).toBe(30_000);  // 30%
    expect(byId.s405l.expense).toBe(20_000); // 20%
    expect(byId.s406m.expense).toBe(60_000); // 60%
    expect(byId.s406o.expense).toBe(30_000); // 30%
    expect(byId.s407.expense).toBe(60_000);  // 60%
    expect(byId.s408.expense).toBe(100_000); // actual clamped to stream amount
  });

  it('uses 40(1) wage base for PVD/GPF and totalGross for RMF/Annuity/ThaiESG', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.annual40_1 = 500_000;
    input.incomeStreams.push({
      id: 's408',
      type: '40_8',
      label: 'Side biz',
      amount: 500_000,
      expenseMode: 'standard',
      actualExpense: 0,
    });
    input.deductions.pvd = 120_000; // cap is 15% of 500k = 75,000
    input.deductions.gpf = 200_000; // cap is 30% of 500k = 150,000
    input.deductions.rmf = 280_000; // cap is 30% of 1,000k = 300,000
    input.deductions.thaiEsgNew = 300_000; // cap is min(300k, 30% of 1,000k) = 300,000

    const res = calculateThaiTax2569(input);
    expect(res.deductions.pvdCap).toBe(75_000);
    expect(res.deductions.pvdUsed).toBe(75_000);
    expect(res.deductions.gpfCap).toBe(150_000);
    expect(res.deductions.gpfUsed).toBe(150_000);
    expect(res.deductions.rmfCap).toBe(300_000);
    expect(res.deductions.rmfUsed).toBe(280_000);
    expect(res.deductions.retirementRawTotal).toBe(505_000);
    expect(res.deductions.retirementTotal).toBe(500_000);
    expect(res.deductions.thaiEsgNewUsed).toBe(300_000);
  });

  it('sanitizes NaN and negative numbers safely without crashing', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'monthly';
    input.monthlySalary = Number.NaN;
    input.bonus = -50_000;
    input.deductions.sso = -1_000;
    input.deductions.parentCount = 99;
    input.withholdingTax = Number.POSITIVE_INFINITY;

    const res = calculateThaiTax2569(input);
    expect(res.totalGross).toBe(0);
    expect(res.deductions.sso).toBe(0);
    expect(res.deductions.parents).toBe(120_000); // clamped max 4 parents
    expect(res.withholdingTax).toBe(0);
    expect(res.taxPayable).toBe(0);
  });

  it('simulateAdditionalDeductions enforces exact caps matching main engine (no cap bypass)', () => {
    const base = structuredClone(TAX_PRESETS_2569[1].input);
    const sim = simulateAdditionalDeductions(base, {
      thaiEsgNew: 500_000, // exceeds 30% of 840k (252,000)
      health: 50_000,      // exceeds health 25k sub-cap
      solar: 300_000,      // exceeds 200k cap
    });

    // Original input must remain unmutated
    expect(base.deductions.solar).toBe(0);
    // Simulated result must match recalculating simulatedInput directly
    const direct = calculateThaiTax2569(sim.simulatedInput);
    expect(sim.after.taxPayable).toBe(direct.taxPayable);
    expect(sim.after.deductions.thaiEsgNewUsed).toBeLessThanOrEqual(252_000);
    expect(sim.after.deductions.healthUsed).toBe(25_000);
    expect(sim.after.deductions.solar).toBe(200_000);
    expect(sim.taxSaved).toBe(Math.max(0, sim.before.taxPayable - sim.after.taxPayable));
  });

  it('getTaxSavingOpportunities returns sorted opportunities for taxable presets and empty for zero tax', () => {
    const zeroRes = calculateThaiTax2569(createEmptyTaxInput());
    expect(getTaxSavingOpportunities(createEmptyTaxInput(), zeroRes)).toEqual([]);

    const mid = structuredClone(TAX_PRESETS_2569[1].input);
    const midRes = calculateThaiTax2569(mid);
    const opps = getTaxSavingOpportunities(mid, midRes);
    expect(opps.length).toBeGreaterThan(0);
    for (let i = 1; i < opps.length; i++) {
      expect(opps[i - 1].estimatedTaxSaved).toBeGreaterThanOrEqual(opps[i].estimatedTaxSaved);
    }
  });

  it('getTaxSavingOpportunities omits sub-0.5 THB (฿0 rounded) opportunities at netIncome = 150,001', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    // 100,000 exp (50% capped) + 60,000 personal => netIncome = 310,001 - 160,000 = 150,001
    // method1Tax = 1 * 0.05 = 0.05 THB
    input.annual40_1 = 310_001;
    const res = calculateThaiTax2569(input);
    expect(res.netIncome).toBe(150_001);
    expect(res.method1Tax).toBeCloseTo(0.05, 5);
    expect(getTaxSavingOpportunities(input, res)).toEqual([]);
  });

  it('combines 40(3) standard expense cap across multiple 40(3) streams (max 100,000 THB)', () => {
    const input = createEmptyTaxInput();
    input.incomeStreams = [
      { id: 'c1', type: '40_3', label: 'ลิขสิทธิ์หนังสือ', amount: 160_000, expenseMode: 'standard', actualExpense: 0 },
      { id: 'c2', type: '40_3', label: 'ค่าลิขสิทธิ์เพลง', amount: 160_000, expenseMode: 'standard', actualExpense: 0 },
    ];
    const res = calculateThaiTax2569(input);
    expect(res.streamResults[0].expense).toBe(80_000);
    expect(res.streamResults[1].expense).toBe(20_000);
    expect(res.totalExpense).toBe(100_000);
  });

  it('does not let 40(3) actual expense mode consume the standard 40(3) 100,000 cap', () => {
    const input = createEmptyTaxInput();
    input.incomeStreams = [
      { id: 'a1', type: '40_3', label: 'ลิขสิทธิ์ตามจริง', amount: 200_000, expenseMode: 'actual', actualExpense: 120_000 },
      { id: 's1', type: '40_3', label: 'ลิขสิทธิ์เหมา', amount: 200_000, expenseMode: 'standard', actualExpense: 0 },
    ];
    const res = calculateThaiTax2569(input);
    expect(res.streamResults[0].expense).toBe(120_000);
    expect(res.streamResults[1].expense).toBe(100_000);
    expect(res.totalExpense).toBe(220_000);
  });

  it('applies sequential separate caps for 2x e-Donation and 1x general donation', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    // 1,160,000 - 100,000 expense - 60,000 personal = 1,000,000 beforeDonationNet
    input.annual40_1 = 1_160_000;
    // 2x cap = 10% of 1,000,000 = 100,000 (donate 60,000 -> 120,000 raw, capped at 100,000)
    // remaining = 900,000; general 1x cap = 10% of 900,000 = 90,000 (donate 100,000 -> capped at 90,000)
    input.deductions.donationEdu = 60_000;
    input.deductions.donationGeneral = 100_000;
    const res = calculateThaiTax2569(input);
    expect(res.deductions.beforeDonationNet).toBe(1_000_000);
    expect(res.deductions.donationCap).toBe(100_000);
    expect(res.deductions.donationUsed).toBe(190_000);
    expect(res.netIncome).toBe(810_000);
  });
});

describe('2569 high-priority features (PND94, Dividend §47 ทวิ, Foreign DTA, Spouse, SSO months, ESGX LTF)', () => {
  it('deducts ภ.ง.ด.94 half-year tax paid credit from final balance', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    // gross = 660,000 - 100k exp - 60k personal = 500k net -> tax = 27,500
    input.annual40_1 = 660_000;
    input.withholdingTax = 20_000;
    input.pnd94TaxPaid = 10_000;
    const res = calculateThaiTax2569(input);
    expect(res.taxPayable).toBe(27_500);
    expect(res.pnd94TaxPaid).toBe(10_000);
    expect(res.totalTaxCredits).toBe(30_000);
    expect(res.balance).toBe(-2_500);
    expect(res.balanceStatus).toBe('refund');
  });

  it('computes Thai dividend tax credit (§47 ทวิ) gross-up and credit when included', () => {
    const excluded = createEmptyTaxInput();
    excluded.incomeMode = 'annual';
    excluded.annual40_1 = 660_000;
    excluded.thaiDividendGross = 80_000;
    excluded.thaiDividendCorporateRate = 0.2;
    excluded.includeDividendInCalc = false;
    const resEx = calculateThaiTax2569(excluded);
    expect(resEx.formType).toBe('ภ.ง.ด.91');
    expect(resEx.dividendTaxCredit).toBe(0);
    expect(resEx.dividendTaxCreditPotential).toBeCloseTo(20_000, 5);
    expect(resEx.dividendGrossUp).toBe(0);
    expect(resEx.totalGross).toBe(660_000);

    const included = { ...excluded, includeDividendInCalc: true };
    const resIn = calculateThaiTax2569(included);
    expect(resIn.formType).toBe('ภ.ง.ด.90');
    expect(resIn.dividendTaxCredit).toBeCloseTo(20_000, 5);
    expect(resIn.dividendGrossUp).toBeCloseTo(100_000, 5);
    expect(resIn.totalGross).toBe(760_000);
    expect(resIn.non40_1Gross).toBe(100_000);
    // net = 760k - 100k - 60k = 600k -> tax = 27,500 + 100k*0.15 = 42,500
    expect(resIn.taxBeforeCredits).toBe(42_500);
    expect(resIn.totalTaxCredits).toBe(20_000);
    expect(resIn.balance).toBe(22_500);
    expect(resIn.balanceStatus).toBe('pay');
  });

  it('includes foreign-source income in Method 2 check and caps DTA foreign tax credit pro-rata', () => {
    const input = createEmptyTaxInput();
    input.incomeMode = 'annual';
    input.annual40_1 = 500_000;
    input.foreignIncomeThb = 500_000;
    input.foreignTaxPaidThb = 100_000; // exceeds pro-rata Thai tax attributable

    const res = calculateThaiTax2569(input);
    expect(res.formType).toBe('ภ.ง.ด.90');
    expect(res.totalGross).toBe(1_000_000);
    expect(res.non40_1Gross).toBe(500_000);
    expect(res.method2Eligible).toBe(true);
    // net = 1,000,000 - 100,000 - 60,000 = 840,000
    // tax = 0 + 7,500 + 20,000 + 37,500 + (90,000 * 0.20 = 18,000) = 83,000
    expect(res.taxBeforeCredits).toBe(83_000);
    // pro-rata share = 500k / 1M = 50% -> 41,500
    expect(res.thaiTaxAttributableToForeignIncome).toBeCloseTo(41_500, 5);
    expect(res.foreignTaxCredit).toBeCloseTo(41_500, 5);
    expect(res.balance).toBeCloseTo(41_500, 5);

    // When actual foreign tax paid is lower than pro-rata, claim actual paid
    const lowerPaid = calculateThaiTax2569({ ...input, foreignTaxPaidThb: 12_000 });
    expect(lowerPaid.foreignTaxCredit).toBe(12_000);
    expect(lowerPaid.balance).toBe(71_000);
  });

  it('computes spouse joint filing comparison when spouse has income or joint mode is active', () => {
    const solo = createEmptyTaxInput();
    solo.annual40_1 = 600_000;
    solo.incomeMode = 'annual';
    expect(calculateThaiTax2569(solo).jointComparison).toBeNull();

    const couple = createEmptyTaxInput();
    couple.incomeMode = 'annual';
    couple.annual40_1 = 1_000_000;
    couple.spouse40_1 = 200_000;
    couple.spouseOther = 0;
    couple.spouseFilingMode = 'separate';
    const res = calculateThaiTax2569(couple);
    expect(res.jointComparison).not.toBeNull();
    expect(res.jointComparison!.hasSpouseIncome).toBe(true);
    expect(res.jointComparison!.separate.totalTax).toBeGreaterThan(0);
    expect(res.jointComparison!.jointAll.totalTax).toBeGreaterThan(0);
    expect(res.jointComparison!.jointNon40_1.totalTax).toBeGreaterThan(0);
    // Separate is optimal or lower than jointAll when both spouses earn 40(1)
    expect(res.jointComparison!.bestTotalTax).toBeLessThanOrEqual(
      res.jointComparison!.separate.totalTax,
    );
    expect(res.jointComparison!.recommendedMode).toBeDefined();
  });

  it('calculates SSO contribution by months worked with 17,500 THB monthly wage cap', () => {
    expect(suggestSsoAnnualByMonths(17_500, 12)).toBe(10_500);
    expect(suggestSsoAnnualByMonths(30_000, 6)).toBe(5_250);
    expect(suggestSsoAnnualByMonths(15_000, 4)).toBe(3_000);
    expect(suggestSsoAnnualByMonths(20_000, 15)).toBe(10_500); // clamped to 12 months
    expect(suggestSsoAnnualByMonths(20_000, 0)).toBe(875); // clamped to 1 month
    expect(suggestSsoAnnualByMonths(-10_000, 6)).toBe(0);
  });

  it('calculates annual Thai ESGX deduction from 2568 LTF switch amount', () => {
    expect(calculateEsgxAnnualFromLtf(0)).toBe(0);
    expect(calculateEsgxAnnualFromLtf(300_000)).toBe(0);
    expect(calculateEsgxAnnualFromLtf(400_000)).toBe(25_000);
    expect(calculateEsgxAnnualFromLtf(500_000)).toBe(50_000);
    expect(calculateEsgxAnnualFromLtf(1_200_000)).toBe(50_000);
    expect(calculateEsgxAnnualFromLtf(-50_000)).toBe(0);
  });

  it('normalizes legacy TaxInput payloads missing new optional fields safely', () => {
    const legacy = {
      incomeMode: 'annual' as const,
      monthlySalary: 0,
      bonus: 0,
      annual40_1: 500_000,
      incomeStreams: [],
      deductions: createEmptyTaxInput().deductions,
      withholdingTax: 10_000,
    };
    const normalized = normalizeTaxInput(legacy);
    expect(normalized.pnd94TaxPaid).toBe(0);
    expect(normalized.thaiDividendCorporateRate).toBe(0.2);
    expect(normalized.includeDividendInCalc).toBe(false);
    expect(normalized.spouseFilingMode).toBe('separate');
    expect(normalized.ssoMonthsWorked).toBe(12);
    expect(normalized.ltfSwitched2568).toBe(0);

    const res = calculateThaiTax2569(legacy);
    expect(res.totalGross).toBe(500_000);
    expect(res.pnd94TaxPaid).toBe(0);
    expect(res.dividendTaxCredit).toBe(0);
    expect(res.foreignTaxCredit).toBe(0);
    expect(res.jointComparison).toBeNull();
  });
});

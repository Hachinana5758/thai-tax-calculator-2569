import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { STORAGE_KEY } from '../constants/taxRules2569';

// Mock export triggers so jsdom does not try to fetch /fonts/ or create real downloads
vi.mock('../utils/exportCsv', async () => {
  const actual = await vi.importActual<typeof import('../utils/exportCsv')>('../utils/exportCsv');
  return {
    ...actual,
    downloadTaxCsv: vi.fn(),
  };
});

vi.mock('../utils/exportPdf', async () => {
  const actual = await vi.importActual<typeof import('../utils/exportPdf')>('../utils/exportPdf');
  return {
    ...actual,
    downloadTaxPdf: vi.fn().mockResolvedValue(undefined),
  };
});

describe('Thai Tax Calculator 2569 App (UI & Interactive Flows)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders Thai header, bright Fintech summary, and default ภ.ง.ด.91 badge', () => {
    render(<App />);

    const header = screen.getByRole('banner');
    expect(
      within(header).getByRole('heading', { name: /คำนวณภาษีเงินได้บุคคลธรรมดา/i }),
    ).toBeInTheDocument();
    expect(within(header).getByText('ปีภาษี 2569')).toBeInTheDocument();
    expect(screen.getByTestId('header-form-badge')).toHaveTextContent('ภ.ง.ด.91');
    expect(screen.getByTestId('summary-tax-payable')).toBeInTheDocument();
  });

  it('syncs income values cleanly when switching Monthly <-> Annual mode', () => {
    render(<App />);

    // Default blank form starts at 0
    const monthlyInput = screen.getByLabelText(/เงินเดือนประจำ/i) as HTMLInputElement;
    expect(monthlyInput.value).toBe('');

    fireEvent.change(monthlyInput, { target: { value: '60000' } });
    const bonusInput = screen.getByLabelText(/โบนัสทั้งปี/i) as HTMLInputElement;
    fireEvent.change(bonusInput, { target: { value: '120000' } });

    fireEvent.click(screen.getByRole('button', { name: 'รายปี' }));
    const annualInput = screen.getByLabelText(/เงินได้ 40\(1\) เงินเดือน \+ โบนัสรวมทั้งปี/i) as HTMLInputElement;
    expect(annualInput.value).toBe('840,000.00');

    fireEvent.click(screen.getByRole('button', { name: 'รายเดือน' }));
    const syncedMonthly = screen.getByLabelText(/เงินเดือนประจำ/i) as HTMLInputElement;
    const syncedBonus = screen.getByLabelText(/โบนัสทั้งปี/i) as HTMLInputElement;
    expect(syncedMonthly.value).toBe('60,000.00');
    expect(syncedBonus.value).toBe('120,000.00');
  });

  it('switches badge to ภ.ง.ด.90 and updates gross/tax when adding an extra income stream', () => {
    render(<App />);

    expect(screen.getByTestId('header-form-badge')).toHaveTextContent('ภ.ง.ด.91');
    const initialTaxText = screen.getByTestId('summary-tax-payable').textContent;

    fireEvent.click(screen.getByRole('button', { name: /เพิ่มรายได้เสริม/i }));
    const streamCard = screen.getByTestId('income-stream-card-0');
    const amountInput = within(streamCard).getByLabelText(/รายได้ต่อปี/i);
    fireEvent.change(amountInput, { target: { value: '500000' } });

    expect(screen.getByTestId('header-form-badge')).toHaveTextContent('ภ.ง.ด.90');
    const updatedTaxText = screen.getByTestId('summary-tax-payable').textContent;
    expect(updatedTaxText).not.toBe(initialTaxText);
    expect(screen.getByTestId('method-comparison-card')).toBeInTheDocument();
  });

  it('does not render removed preset buttons in header and shows reset button', () => {
    render(<App />);

    expect(screen.queryByRole('button', { name: /พนักงานเริ่มต้น/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /มนุษย์เงินเดือนระดับกลาง/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /รายได้สูง \+ ฟรีแลนซ์\/ธุรกิจ/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ล้างข้อมูล/i })).toBeInTheDocument();
  });

  it('navigates across all 4 tabs cleanly', () => {
    render(<App />);
    const main = screen.getByRole('main');

    fireEvent.click(screen.getByRole('tab', { name: /จำลองแผน/i }));
    expect(
      within(main).getByRole('heading', { name: /จำลองแผนลดหย่อนเพิ่มเติม/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /สรุป & ส่งออก/i }));
    expect(
      within(main).getByRole('heading', { name: /สรุปผลและส่งออกรายงานภาษี/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /คู่มือภาษี 2569/i }));
    expect(
      within(main).getByRole('heading', { name: /คู่มือภาษีเงินได้บุคคลธรรมดา ปีภาษี 2569/i }),
    ).toBeInTheDocument();
    expect(within(main).getByText(/31 มีนาคม 2570/)).toBeInTheDocument();
    expect(within(main).getByText(/8 เมษายน 2570/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /คำนวณภาษี/i }));
    expect(
      within(main).getByRole('heading', { name: /รายได้และภาษีหัก ณ ที่จ่าย/i }),
    ).toBeInTheDocument();
  });

  it('shows before/after savings in What-If Simulator and applies plan to calculator', () => {
    render(<App />);

    const monthlyInput = screen.getByLabelText(/เงินเดือนประจำ/i) as HTMLInputElement;
    fireEvent.change(monthlyInput, { target: { value: '60000' } });

    const initialTax = screen.getByTestId('summary-tax-payable').textContent;

    fireEvent.click(screen.getByRole('tab', { name: /จำลองแผน/i }));
    const esgSlider = screen.getByLabelText(/ซื้อ Thai ESG \/ ESGX เพิ่ม/i);
    fireEvent.change(esgSlider, { target: { value: '100000' } });

    const savedText = screen.getByTestId('sim-tax-saved').textContent;
    expect(savedText).not.toBe('฿0');

    fireEvent.click(screen.getByRole('button', { name: /นำแผนนี้ไปใช้จริง/i }));

    // Should return to calculator tab with updated tax payable
    expect(screen.getByRole('heading', { name: /รายได้และภาษีหัก ณ ที่จ่าย/i })).toBeInTheDocument();
    const newTax = screen.getByTestId('summary-tax-payable').textContent;
    expect(newTax).not.toBe(initialTax);
  });

  it('displays Method 2 alert badge when non-40(1) income triggers Method 2 (> 1,000,000 THB & > Method 1)', () => {
    render(<App />);

    // Switch to annual mode with 0 salary, then add 40(8) stream of 1,200,000 THB
    // Method 1 on 480k gross after 60% expense (720k) -> net = 420k - 10.5k... make it low by switching preset/clearing
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 3,
        updatedAt: new Date().toISOString(),
        data: {
          incomeMode: 'annual',
          monthlySalary: 0,
          bonus: 0,
          annual40_1: 0,
          incomeStreams: [
            {
              id: 'm2-test',
              type: '40_8',
              label: 'ค้าขายออนไลน์',
              amount: 1_200_000,
              expenseMode: 'actual',
              actualExpense: 1_100_000,
            },
          ],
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
        },
      }),
    );

    render(<App />);

    const alerts = screen.getAllByTestId('method2-alert');
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts[0]).toHaveTextContent(/ใช้วิธีที่ 2/);
  });

  it('wires CSV, PDF, and Copy export buttons cleanly', async () => {
    const csvMod = await import('../utils/exportCsv');
    const pdfMod = await import('../utils/exportPdf');
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /สรุป & ส่งออก/i }));

    fireEvent.click(screen.getByRole('button', { name: /ดาวน์โหลด CSV/i }));
    expect(csvMod.downloadTaxCsv).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /ดาวน์โหลด PDF/i }));
    await waitFor(() => {
      expect(pdfMod.downloadTaxPdf).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /คัดลอกสรุป/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
    });
  });

  it('renders all 4 snapshot cap progress bars in DeductionSection', () => {
    render(<App />);
    const deductionSection = screen.getByRole('region', { name: /ค่าลดหย่อนภาษี ปี 2569/i });
    const snapshotBars = within(deductionSection).getAllByRole('progressbar');
    const barLabels = snapshotBars.map((el) => el.getAttribute('aria-label'));
    expect(barLabels).toContain('ประกันสังคม (ปี 2569)');
    expect(barLabels).toContain('ประกันชีวิต + สุขภาพ (+ บำนาญส่วนเติมเต็ม)');
    expect(barLabels).toContain('กลุ่มเกษียณรวม (PVD/GPF/RMF/บำนาญ/กอช.)');
    expect(barLabels).toContain('Thai ESG / ESGX (ซื้อใหม่ปี 2569)');
  });

  it('simulates annuity overflow past 100k Life+Health and displays accurate extra-cash return percentage', () => {
    // High-earner preset with Life+Health already capped at 100,000 THB (life: 75k, health: 25k)
    // and sufficient income for annuity overflow into the 500k Retirement cap.
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 3,
        updatedAt: new Date().toISOString(),
        data: {
          incomeMode: 'annual',
          monthlySalary: 0,
          bonus: 0,
          annual40_1: 2_000_000,
          incomeStreams: [],
          deductions: {
            hasSpouse: false,
            childFirstCount: 0,
            childSecondPlusCount: 0,
            parentCount: 0,
            disabledCareCount: 0,
            maternity: 0,
            sso: 10_500,
            life: 75_000,
            health: 25_000,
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
        },
      }),
    );

    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /จำลองแผน/i }));

    // Life+Health is already full (100k), so annuity must overflow into Retirement 500k cap
    const annuitySlider = screen.getByLabelText(/ซื้อประกันบำนาญเพิ่ม/i) as HTMLInputElement;
    expect(annuitySlider.id).toBe('slider-annuity');
    fireEvent.change(annuitySlider, { target: { value: '100000' } });

    // Net income = 2,000,000 - 100,000 - 60,000 - 10,500 - 100,000 = 1,729,500 (25% bracket)
    // Adding 100,000 annuity saves 25,000 THB -> 25.0% of extra cash invested
    expect(screen.getByTestId('sim-tax-saved')).toHaveTextContent('฿25,000');
    expect(screen.getByTestId('sim-extra-cash-pct')).toHaveTextContent(
      'ประหยัดภาษี ≈ 25.0% ของเงินที่ลงเพิ่ม',
    );
    expect(screen.getByTestId('sim-bill-reduction-pct')).toHaveTextContent(/ลดภาระภาษีลง .* จากภาษีเดิม/);
  });
});

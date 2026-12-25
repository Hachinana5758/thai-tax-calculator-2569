# Project: Thai Tax Calculator 2569 (React / Vite / TypeScript)

## Architecture
Client-side single-page React 19 + Vite 8 + TypeScript + Tailwind CSS v4 web application for calculating Thai Personal Income Tax Year 2569 (2026), filed early 2027 (`ภ.ง.ด.91` / `ภ.ง.ด.90`). All UI text is in Thai with a bright, high-contrast **2026 Fintech Light Theme** (Porcelain White `#F8FAFC` / `#FFFFFF`, Royal Indigo `#4F46E5`, Cobalt/Cyan `#0EA5E9`, Mint Emerald `#10B981`, Slate text `#0F172A` / `#475569`). No dark mode, no legacy burgundy/maroon/beige/serif.

- Pure deterministic calculation core: `src/utils/taxEngine.ts` (zero DOM dependency). What-If Simulator ALWAYS clones `TaxInput` and runs through `calculateThaiTax2569()` so previews match applied state 100% with zero cap bypass.
- Self-hosted Thai fonts: `@fontsource/ibm-plex-sans-thai` + `@fontsource/noto-sans-thai` for web UI; `public/fonts/NotoSansThai-Regular.ttf` and `public/fonts/NotoSansThai-Bold.ttf` (copied from `@expo-google-fonts/noto-sans-thai`) for lazy-loaded `pdfmake` offline Thai PDF generation, plus `@media print` vector print report.
- Persistence: `localStorage` under versioned key `thai_tax_2569_v2`.

## Code Layout
```text
/home/antigravity/thai-tax-calculator-2569/
├── PROJECT.md
├── README.md
├── index.html                        # lang="th", Thai <title>, clean SVG favicon
├── package.json
├── tsconfig.json
├── vite.config.ts                    # react(), tailwindcss(), vitest jsdom config
├── public/
│   └── fonts/                        # NotoSansThai-Regular.ttf, NotoSansThai-Bold.ttf
├── src/
│   ├── main.tsx                      # Entry point, imports @fontsource weights & index.css
│   ├── index.css                     # Tailwind v4 @import + @theme Fintech tokens + @media print
│   ├── App.tsx                       # Root state orchestrator, 4 tabs, presets, localStorage
│   ├── types/
│   │   └── tax.ts                    # TaxInput, IncomeStream, DeductionInput, TaxResult, etc.
│   ├── constants/
│   │   └── taxRules2569.ts           # Brackets, caps, 40(1)-40(8) rules, presets, Thai labels
│   ├── utils/
│   │   ├── format.ts                 # THB currency, % formatting, safe number parsing
│   │   ├── taxEngine.ts              # Pure deterministic ภ.ง.ด.91/90 engine (Method 1 & Method 2)
│   │   ├── exportCsv.ts              # UTF-8 BOM RFC-4180 CSV generator + formula guard + download
│   │   └── exportPdf.ts              # buildTaxPdfDefinition() + lazy-loaded pdfmake download
│   ├── hooks/
│   │   └── useLocalStorage.ts        # Safe versioned localStorage persistence hook
│   ├── components/
│   │   ├── Header.tsx                # Brand, 2569 badge, form badge, preset pills, nav tabs
│   │   ├── SummaryHero.tsx           # Sticky/top live KPI summary, Method 2 badge, WHT status
│   │   ├── IncomeSection.tsx         # Monthly/annual toggle (synced), bonus, multi extra streams, WHT
│   │   ├── DeductionSection.tsx      # All 2569 deductions w/ live cap progress bars & helper notes
│   │   ├── TaxBreakdown.tsx          # Progressive bracket table, active band, Method 1 vs 2 card
│   │   ├── TaxCharts.tsx             # Recharts: bracket bar chart + income allocation donut
│   │   ├── WhatIfSimulator.tsx       # Cap-aware sliders, before/after bars, tax optimizer, Apply
│   │   ├── ExportSummaryView.tsx     # Full itemized ภ.ง.ด.90/91 sheet + PDF/CSV/Print/Copy
│   │   ├── TaxGuide.tsx              # 2569 updates, 91 vs 90, Method 2, filing deadlines (2570)
│   │   └── PrintReport.tsx           # Clean print-only vector report for window.print()
│   └── test/
│       ├── setup.ts                  # @testing-library/jest-dom + ResizeObserver mock
│       ├── taxEngine.test.ts         # All 14+ edge cases, caps, overflow, Method 2
│       ├── exportCsv.test.ts         # UTF-8 BOM, Thai text, RFC-4180 escaping, formula guard
│       ├── exportPdf.test.ts         # pdfmake docDefinition + real Thai content assertions
│       └── App.test.tsx              # Component & interactive flow tests (Thai UI)
```

## Feature Inventory
| # | Feature | Milestone | Source |
|---|---------|-----------|--------|
| 1 | 40(1) Monthly/Annual Salary & Bonus (synced on toggle) | M1 + M2 | ORIGINAL_REQUEST, Survey 1 & 3 |
| 2 | Multi-stream Extra Income 40(2)–40(8) (standard vs actual expense, rental/liberal subtypes) | M1 + M2 | Survey 1 & 3 |
| 3 | Combined 40(1)+40(2) expense cap (50%, max 100,000 THB) | M1 | Survey 3 |
| 4 | Auto Form Recommendation (`ภ.ง.ด.91` vs `ภ.ง.ด.90`) | M1 + M2 | Survey 3 |
| 5 | Personal & Family allowances (personal 60k, spouse 60k, child1 30k, child2+ 60k, parents 30k max 4, disabled 60k, maternity 60k) | M1 + M2 | Survey 1 & 3 |
| 6 | Social Security 2569 (max 10,500 THB; auto-fill helper from salary) | M1 + M2 | ORIGINAL_REQUEST, Survey 3 |
| 7 | Life + Health combined 100k (Health ≤ 25k) + Parents' Health ≤ 15k | M1 + M2 | ORIGINAL_REQUEST, Survey 3 |
| 8 | Annuity Overflow into unused Life+Health 100k gap + Retirement 500k combined cap (PVD 15% of 40(1) wages, GPF 30% of 40(1) wages, RMF 30% taxable, Annuity remainder 15% max 200k, NSF ≤ 30k) | M1 + M2 | ORIGINAL_REQUEST, Survey 1 & 3 |
| 9 | Thai ESG / ESGX new (30% taxable, max 300k, separate from 500k) | M1 + M2 | ORIGINAL_REQUEST, Survey 3 |
| 10 | Thai ESGX switch from 2568 LTF (max 50k/yr, separate from 300k new) | M1 + M2 | ORIGINAL_REQUEST, Survey 1 & 3 |
| 11 | Solar Rooftop 2569 (On-Grid ≤ 10 kWp, e-Tax Invoice, max 200k) | M1 + M2 | ORIGINAL_REQUEST, Survey 3 |
| 12 | Home Loan Interest (max 100k) | M1 + M2 | ORIGINAL_REQUEST, Survey 3 |
| 13 | Political Party Donation (max 10k, e-Donation, outside 10% cap) | M1 + M2 | ORIGINAL_REQUEST, Survey 1 & 3 |
| 14 | e-Donation (2x edu/sport/public hospital, 1x general, combined ≤ 10% of net after other deductions) | M1 + M2 | ORIGINAL_REQUEST, Survey 3 |
| 15 | Progressive Tax Brackets (0%–35%) + per-bracket breakdown & marginal/effective rates | M1 + M2 | ORIGINAL_REQUEST, Survey 3 |
| 16 | Method 2 (0.5%) check (non-40(1) ≥ 120k, overrides only if > 5,000 and > Method 1) + explicit UI badge & Key Insight adaptation | M1 + M2 | ORIGINAL_REQUEST, Survey 1 & 3 |
| 17 | Withholding Tax (50 ทวิ) refund / payable / exact even state | M1 + M2 | Survey 1 & 3 |
| 18 | Cap-aware What-If Simulator (clones `TaxInput` through same engine) + Tax Saving Optimizer + Apply | M2 | Survey 1 & 3 |
| 19 | Interactive Charts (Recharts Donut + Progressive Bracket Bar) & Live Deduction Cap Progress Bars | M2 | ORIGINAL_REQUEST, Survey 1 & 3 |
| 20 | Realistic Thai Presets (3 profiles) + `localStorage` auto-save (`thai_tax_2569_v2`) + Reset | M1 + M2 | Survey 3 |
| 21 | UTF-8 BOM CSV export (Excel Thai compatible, RFC-4180 + formula injection guard) | M1 + M2 | ORIGINAL_REQUEST, Survey 2 |
| 22 | Thai-safe PDF export (lazy `pdfmake` + bundled `NotoSansThai` TTF) + `@media print` report + Copy summary | M1 + M2 | ORIGINAL_REQUEST, Survey 2 |
| 23 | Tax Guide 2569 (updates, 91 vs 90, Method 2 explainer, deadlines Mar 31 / Apr 8, 2570) | M2 | Survey 1 & 3 |
| 24 | Automated Unit + Component Tests (Vitest + RTL) & Production Build verified | M1 + M2 + V | ORIGINAL_REQUEST |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Core Scaffold, Tax Engine & Export Modules | Vite/React/TS/Tailwind v4 scaffold, Thai fonts copied to `public/fonts/`, `types/tax.ts`, `taxRules2569.ts`, `format.ts`, `taxEngine.ts`, `useLocalStorage.ts`, `exportCsv.ts`, `exportPdf.ts`, unit tests (`taxEngine`, `exportCsv`, `exportPdf`) | none | DONE (23/23 tests, 0 TS errors, build OK) |
| M2 | Modern 2026 Fintech Thai UI & Component Tests | All components in `src/components/`, `App.tsx`, `main.tsx`, `App.test.tsx`, `README.md`, clean production build | M1 | DONE (31/31 tests, 0 TS errors, pdfmake lazy chunk verified) |
| V | Parallel Verification Wave | 2 Reviewers + 2 Challengers + 1 Forensic Auditor independently verifying build, tests, tax math, exports, UI, and integrity | M2 | DONE (PASS — 34/34 tests, 0 TS errors, clean audit) |

## Interface Contracts
### `src/utils/taxEngine.ts`
- `calculateThaiTax2569(input: TaxInput): TaxResult`
- `simulateAdditionalDeductions(input: TaxInput, deltas: SimulatorDeltas): { before: TaxResult; after: TaxResult; simulatedInput: TaxInput; taxSaved: number; effectiveSavingsPct: number }`
- `getTaxSavingOpportunities(input: TaxInput, result: TaxResult): SavingOpportunity[]`
- `suggestSsoAnnual(monthlySalary: number): number` (returns `Math.min(10_500, Math.round(Math.max(0, monthlySalary) * 0.05 * 12))`)

### `src/utils/exportCsv.ts`
- `buildTaxCsv(input: TaxInput, result: TaxResult): string` (starts with `\uFEFF`, RFC-4180 escaped, formula-injection guarded)
- `downloadTaxCsv(input: TaxInput, result: TaxResult, filename?: string): void`

### `src/utils/exportPdf.ts`
- `buildTaxPdfDefinition(input: TaxInput, result: TaxResult): TDocumentDefinitions` (pure, testable, uses `NotoSansThai` font)
- `downloadTaxPdf(input: TaxInput, result: TaxResult, filename?: string): Promise<void>` (lazy-loads `pdfmake` and fetches/embeds local `/fonts/NotoSansThai-Regular.ttf` & `Bold.ttf`)

import {
  BookOpen,
  Calculator,
  FileDown,
  Lock,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { TAX_PRESETS_2569, TAX_YEAR_BE } from '../constants/taxRules2569';
import type { TaxFormType, TaxPreset } from '../types/tax';

export type AppTab = 'calc' | 'whatif' | 'export' | 'guide';

interface HeaderProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  formType: TaxFormType;
  activePresetId: string | null;
  onSelectPreset: (preset: TaxPreset) => void;
  onReset: () => void;
  confirmingReset: boolean;
  onCancelReset: () => void;
}

const NAV_TABS: { id: AppTab; label: string; shortLabel: string; icon: typeof Calculator }[] = [
  { id: 'calc', label: 'คำนวณภาษี', shortLabel: 'คำนวณ', icon: Calculator },
  { id: 'whatif', label: 'จำลองแผน', shortLabel: 'จำลองแผน', icon: SlidersHorizontal },
  { id: 'export', label: 'สรุป & ส่งออก', shortLabel: 'ส่งออก', icon: FileDown },
  { id: 'guide', label: 'คู่มือภาษี 2569', shortLabel: 'คู่มือ 2569', icon: BookOpen },
];

export function Header({
  activeTab,
  onTabChange,
  formType,
  activePresetId,
  onSelectPreset,
  onReset,
  confirmingReset,
  onCancelReset,
}: HeaderProps) {
  const isPnd90 = formType === 'ภ.ง.ด.90';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-border-subtle bg-white/95 backdrop-blur-md">
      {/* Top Navbar Row (EVE Tax style: Brand | Single-line Tabs with Underline | Privacy Badge) */}
      <div className="border-b border-border-subtle/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6 min-w-0">
            {/* Brand Logo */}
            <div className="flex shrink-0 items-center gap-2.5 py-3">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#071B24] shadow-sm"
                aria-hidden="true"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none">
                  <path d="M5 7h14l-2 3.2H5V7z" fill="#4ADE80" />
                  <path d="M5 12h11l-2 3.2H5V12z" fill="#2DD4BF" />
                  <path d="M5 17h8l-1.5 2.4H5V17z" fill="#10B981" />
                </svg>
              </div>
              <span className="text-lg font-extrabold tracking-tight text-ink">
                EVE <span className="font-semibold text-brand">Tax</span>
              </span>
            </div>

            <div className="hidden h-6 w-px bg-border-subtle md:block" aria-hidden="true" />

            {/* Single-row Underline Tabs */}
            <nav
              role="tablist"
              aria-label="เมนูหลัก"
              className="flex items-center gap-1 overflow-x-auto whitespace-nowrap"
            >
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onTabChange(tab.id)}
                    className={`relative inline-flex items-center gap-2 px-3.5 py-3.5 text-[15px] font-semibold transition ${
                      isActive ? 'text-brand' : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    {isActive && (
                      <span
                        className="absolute bottom-0 left-2 right-2 h-[3px] rounded-t-full bg-brand"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right Local-Storage Privacy Pill */}
          <div className="hidden shrink-0 items-center gap-1.5 text-sm font-medium text-ink-secondary lg:flex">
            <Lock className="h-4 w-4 text-brand" />
            <span>บันทึกในเครื่อง</span>
          </div>
        </div>
      </div>

      {/* Sub-header Title Strip: Year/Form Eyebrow + H1 + Presets + Reset */}
      <div className="bg-canvas/75">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              <span className="text-brand">ปีภาษี {TAX_YEAR_BE}</span>
              <span className="text-ink-muted">•</span>
              <span
                data-testid="header-form-badge"
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                  isPnd90
                    ? 'border-accent-border bg-accent-soft text-accent-hover'
                    : 'border-emerald-border bg-emerald-soft text-emerald-dark'
                }`}
              >
                {formType}
              </span>
            </div>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
              คำนวณภาษีเงินได้บุคคลธรรมดา
            </h1>
          </div>

          {/* Right Controls: Presets + Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="hidden items-center gap-1 pr-1 text-sm font-medium text-ink-muted xl:inline-flex">
                <Sparkles className="h-4 w-4 text-brand" />
                ตัวอย่าง:
              </span>
              {TAX_PRESETS_2569.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectPreset(preset)}
                    title={preset.description}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                      isSelected
                        ? 'border-brand bg-brand text-white shadow-sm'
                        : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-border hover:bg-brand-soft hover:text-brand'
                    }`}
                  >
                    <span>{preset.name}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-surface-muted text-ink-muted'
                      }`}
                    >
                      {preset.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            {confirmingReset ? (
              <div className="flex items-center gap-2 rounded-lg border border-amber-border bg-amber-soft px-3 py-1.5">
                <span className="text-sm font-medium text-amber-dark">ยืนยันล้าง?</span>
                <button
                  type="button"
                  onClick={onReset}
                  className="rounded-md bg-amber-brand px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-dark"
                >
                  ยืนยัน
                </button>
                <button
                  type="button"
                  onClick={onCancelReset}
                  className="rounded-md px-2 py-1 text-xs font-medium text-ink-secondary hover:bg-white/80"
                >
                  ยกเลิก
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3.5 py-1.5 text-sm font-medium text-ink-secondary transition hover:border-border-strong hover:bg-surface-muted hover:text-ink"
              >
                <RotateCcw className="h-4 w-4" />
                <span>ล้างข้อมูล</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

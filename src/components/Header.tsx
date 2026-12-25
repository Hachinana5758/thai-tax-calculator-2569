import {
  BookOpen,
  Calculator,
  FileDown,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { TAX_PRESETS_2569, TAX_YEAR_BE, TAX_YEAR_CE } from '../constants/taxRules2569';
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
    <header className="no-print sticky top-0 z-30 border-b border-border-subtle/90 bg-white/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand + Form Badge + Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-accent text-white shadow-md shadow-brand/20"
              aria-hidden="true"
            >
              <Calculator className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
                  คำนวณภาษีเงินได้บุคคลธรรมดา
                </h1>
                <span className="inline-flex items-center rounded-full bg-brand-soft px-2.5 py-0.5 text-sm font-semibold text-brand border border-brand-border">
                  ปีภาษี {TAX_YEAR_BE}
                </span>
                <span
                  data-testid="header-form-badge"
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-bold border ${
                    isPnd90
                      ? 'bg-accent-soft text-accent-hover border-accent-border'
                      : 'bg-emerald-soft text-emerald-dark border-emerald-border'
                  }`}
                >
                  {formType}
                </span>
              </div>
              <p className="text-sm text-ink-muted">
                อัปเดตกฎกรมสรรพากรปี {TAX_YEAR_BE} ({TAX_YEAR_CE}) • ยื่นต้นปี 2570 • บันทึกอัตโนมัติในเบราว์เซอร์
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {confirmingReset ? (
              <div className="flex items-center gap-2 rounded-xl border border-amber-border bg-amber-soft px-3 py-1.5">
                <span className="text-sm font-medium text-amber-dark">ยืนยันรีเซ็ตข้อมูล?</span>
                <button
                  type="button"
                  onClick={onReset}
                  className="rounded-lg bg-amber-brand px-2.5 py-1 text-sm font-semibold text-white transition hover:bg-amber-dark"
                >
                  ยืนยัน
                </button>
                <button
                  type="button"
                  onClick={onCancelReset}
                  className="rounded-lg px-2 py-1 text-sm font-medium text-ink-secondary hover:bg-white/70"
                >
                  ยกเลิก
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-white px-3.5 py-2 text-sm font-medium text-ink-secondary transition hover:border-border-strong hover:bg-surface-muted hover:text-ink"
              >
                <RotateCcw className="h-4 w-4" />
                <span>รีเซ็ตค่าเริ่มต้น</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: Nav Tabs + Quick Presets */}
        <div className="flex flex-col gap-3 pb-3 lg:flex-row lg:items-center lg:justify-between">
          <nav
            role="tablist"
            aria-label="เมนูหลัก"
            className="flex flex-wrap gap-1.5 rounded-2xl bg-surface-muted p-1"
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
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm sm:text-[15px] font-semibold transition ${
                    isActive
                      ? 'bg-white text-brand shadow-sm ring-1 ring-border-subtle'
                      : 'text-ink-secondary hover:bg-white/60 hover:text-ink'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Preset Selector Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 pr-1 text-sm font-medium text-ink-muted">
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
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                    isSelected
                      ? 'border-brand bg-brand text-white shadow-sm shadow-brand/25'
                      : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-border hover:bg-brand-soft hover:text-brand'
                  }`}
                >
                  <span>{preset.name}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-surface-muted text-ink-muted'
                    }`}
                  >
                    {preset.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}

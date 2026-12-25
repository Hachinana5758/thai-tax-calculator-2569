import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import {
  DEFAULT_TAX_INPUT,
  STORAGE_KEY,
  STORAGE_VERSION,
  TAX_PRESETS_2569,
  TAX_YEAR_BE,
} from './constants/taxRules2569';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { TaxInput, TaxPreset } from './types/tax';
import { formatThb } from './utils/format';
import { calculateThaiTax2569 } from './utils/taxEngine';
import { DeductionSection } from './components/DeductionSection';
import { ExportSummaryView } from './components/ExportSummaryView';
import { Header, type AppTab } from './components/Header';
import { IncomeSection } from './components/IncomeSection';
import { PrintReport } from './components/PrintReport';
import { SummaryHero } from './components/SummaryHero';
import { TaxBreakdown } from './components/TaxBreakdown';
import { TaxCharts } from './components/TaxCharts';
import { TaxGuide } from './components/TaxGuide';
import { WhatIfSimulator } from './components/WhatIfSimulator';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

function findMatchingPresetId(input: TaxInput): string | null {
  const currentJson = JSON.stringify(input);
  for (const preset of TAX_PRESETS_2569) {
    if (JSON.stringify(preset.input) === currentJson) {
      return preset.id;
    }
  }
  return null;
}

export default function App() {
  const [input, setInput, resetStoredInput] = useLocalStorage<TaxInput>(
    STORAGE_KEY,
    DEFAULT_TAX_INPUT,
    STORAGE_VERSION,
  );
  const [activeTab, setActiveTab] = useState<AppTab>('calc');
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const result = useMemo(() => calculateThaiTax2569(input), [input]);
  const activePresetId = useMemo(() => findMatchingPresetId(input), [input]);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'success') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const nextId = Date.now();
      setToast({ id: nextId, message, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((prev) => (prev?.id === nextId ? null : prev));
      }, 3600);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleSelectPreset = (preset: TaxPreset) => {
    setConfirmingReset(false);
    setInput(structuredClone(preset.input));
    showToast(`โหลดตัวอย่าง "${preset.name}" เรียบร้อยแล้ว`, 'info');
  };

  const handleReset = () => {
    if (!confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    resetStoredInput();
    setConfirmingReset(false);
    showToast('รีเซ็ตข้อมูลกลับเป็นค่าเริ่มต้นแล้ว', 'info');
  };

  const handleApplySimulated = (simulatedInput: TaxInput, taxSaved: number) => {
    setInput(simulatedInput);
    setActiveTab('calc');
    showToast(
      `นำแผนลดหย่อนไปใช้จริงแล้ว (ประหยัดภาษีเพิ่ม ${formatThb(taxSaved)})`,
      'success',
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setConfirmingReset(false);
        }}
        formType={result.formType}
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        onReset={handleReset}
        confirmingReset={confirmingReset}
        onCancelReset={() => setConfirmingReset(false)}
      />

      <main className="no-print mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'calc' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Main Column: Inputs, Charts, Breakdown */}
            <div className="space-y-6 lg:col-span-8">
              <IncomeSection input={input} result={result} onChange={setInput} />
              <DeductionSection input={input} result={result} onChange={setInput} />
              <TaxCharts result={result} />
              <TaxBreakdown result={result} />
            </div>

            {/* Right Sticky Summary Sidebar */}
            <div className="lg:col-span-4">
              <SummaryHero
                result={result}
                onGoToWhatIf={() => setActiveTab('whatif')}
                onGoToExport={() => setActiveTab('export')}
              />
            </div>
          </div>
        )}

        {activeTab === 'whatif' && (
          <WhatIfSimulator
            input={input}
            result={result}
            onApplySimulated={handleApplySimulated}
          />
        )}

        {activeTab === 'export' && (
          <ExportSummaryView
            input={input}
            result={result}
            onNotify={showToast}
          />
        )}

        {activeTab === 'guide' && <TaxGuide />}
      </main>

      <footer className="no-print border-t border-border-subtle bg-white/80 py-5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 text-sm text-ink-muted sm:px-6 lg:px-8">
          <p>
            เครื่องมือคำนวณภาษีเงินได้บุคคลธรรมดา ปีภาษี {TAX_YEAR_BE} • ข้อมูลเก็บไว้เฉพาะในอุปกรณ์ของคุณเท่านั้น
          </p>
          <p>เพื่อการวางแผนเบื้องต้น กรุณาตรวจสอบกับกรมสรรพากร (rd.go.th) ก่อนยื่นแบบจริง</p>
        </div>
      </footer>

      {/* Print-only Vector Report */}
      <PrintReport input={input} result={result} />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 max-w-md"
        >
          <div
            className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-md ${
              toast.tone === 'success'
                ? 'border-emerald-border bg-emerald-soft/95 text-emerald-dark'
                : toast.tone === 'error'
                  ? 'border-danger-border bg-danger-soft/95 text-danger'
                  : 'border-brand-border bg-brand-soft/95 text-brand'
            }`}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            ) : toast.tone === 'error' ? (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <Info className="mt-0.5 h-5 w-5 shrink-0" />
            )}
            <span className="text-sm font-semibold leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="ปิดการแจ้งเตือน"
              className="ml-1 rounded-lg p-0.5 opacity-70 transition hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

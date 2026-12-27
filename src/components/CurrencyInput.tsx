import { useState } from 'react';
import { formatNumber, parseNumberInput } from '../utils/format';

interface CurrencyInputProps {
  id?: string;
  value: number;
  onValueChange: (val: number) => void;
  placeholder?: string;
  className?: string;
  'aria-label'?: string;
  decimals?: number;
}

/**
 * Formats a numeric value cleanly for display when unfocused (e.g. 1,407,744.12).
 */
function formatDisplay(val: number, decimals: number): string {
  if (!Number.isFinite(val) || val <= 0) return '';
  return formatNumber(val, decimals);
}

/**
 * Formats a numeric value for raw editing when focused (no commas so cursor stays stable).
 */
function formatEditing(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '';
  return Number.isInteger(val) ? String(val) : String(Math.round(val * 100) / 100);
}

/**
 * Sanitize user-typed or pasted text to allow digits, a single decimal point, and up to 2 decimal places.
 */
function sanitizeDraft(raw: string): string | null {
  const cleaned = raw.replace(/[฿,\s]/g, '');
  if (cleaned === '') return '';
  if (!/^\d*(\.\d{0,2})?$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export function CurrencyInput({
  id,
  value,
  onValueChange,
  placeholder = '0.00',
  className = '',
  'aria-label': ariaLabel,
  decimals = 2,
}: CurrencyInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState('');

  const displayValue = isFocused ? draft : formatDisplay(value, decimals);

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      value={displayValue}
      placeholder={placeholder}
      onFocus={() => {
        setIsFocused(true);
        setDraft(formatEditing(value));
      }}
      onChange={(e) => {
        const sanitized = sanitizeDraft(e.target.value);
        if (sanitized === null) return;
        setDraft(sanitized);
        onValueChange(parseNumberInput(sanitized));
      }}
      onBlur={() => {
        setIsFocused(false);
        setDraft('');
      }}
      onPaste={(e) => {
        const pasted = e.clipboardData.getData('text');
        const parsed = parseNumberInput(pasted);
        if (parsed > 0 || pasted.replace(/[฿,\s0.]/g, '') === '') {
          e.preventDefault();
          const rounded = Math.round(parsed * 100) / 100;
          setDraft(rounded > 0 ? String(rounded) : '');
          onValueChange(rounded);
        }
      }}
      className={className}
    />
  );
}

import { Pipe, PipeTransform } from '@angular/core';
import { CURRENCIES, NUMBER_LOCALES, displaySettings } from '../../core/state/display-settings';

/** The symbol of the currency chosen in Settings, e.g. '$'. */
export function currencySymbol(): string {
  return CURRENCIES[displaySettings().currency].symbol;
}

/**
 * Formats a number using the currency and number format from Settings.
 * When `decimals` is left out it follows "Show cents in financial summaries" (0 or 2 decimals).
 * The currency only changes the symbol; amounts are not converted.
 */
export function formatMoney(value: number | null | undefined, decimals?: number, signed = false): string {
  if (value == null) return '';
  const s = displaySettings();
  const digits = decimals ?? (s.showCents ? 2 : 0);
  const abs = new Intl.NumberFormat(NUMBER_LOCALES[s.numberFormat], {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Math.abs(value));
  const sign = value < 0 ? '−' : signed && value > 0 ? '+' : '';
  return `${sign}${CURRENCIES[s.currency].symbol}${abs}`;
}

/**
 * {{ 1234 | money }} -> $1,234   {{ -100 | money:2 }} -> −$100.00   {{ 80 | money:2:true }} -> +$80.00
 * Impure on purpose: it must re-run when the user changes their display settings.
 */
@Pipe({ name: 'money', pure: false })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined, decimals?: number, signed = false): string {
    return formatMoney(value, decimals, signed);
  }
}

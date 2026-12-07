import { signal } from '@angular/core';

export type CurrencyCode = 'USD' | 'EUR' | 'EGP';
export type DateFormat = 'MMM DD, YYYY' | 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
export type NumberFormat = '1,234.56' | '1.234,56' | '1 234,56';

export interface DisplaySettings {
  currency: CurrencyCode;
  dateFormat: DateFormat;
  language: string;
  numberFormat: NumberFormat;
  showCategoryColors: boolean;
  compactRows: boolean;
  showCents: boolean;
}

export const DEFAULT_SETTINGS: DisplaySettings = {
  currency: 'USD',
  dateFormat: 'MMM DD, YYYY',
  language: 'en-US',
  numberFormat: '1,234.56',
  showCategoryColors: true,
  compactRows: false,
  showCents: false,
};

export interface Option<T = string> { label: string; value: T; }

export const CURRENCIES: Record<CurrencyCode, { symbol: string; label: string }> = {
  USD: { symbol: '$', label: 'USD — US Dollar ($)' },
  EUR: { symbol: '€', label: 'EUR — Euro (€)' },
  EGP: { symbol: 'E£', label: 'EGP — Egyptian Pound (E£)' },
};

export const CURRENCY_OPTIONS: Option<CurrencyCode>[] = (Object.keys(CURRENCIES) as CurrencyCode[]).map(
  code => ({ label: CURRENCIES[code].label, value: code }),
);

export const DATE_FORMAT_OPTIONS: Option<DateFormat>[] = [
  { label: 'MMM DD, YYYY', value: 'MMM DD, YYYY' },
  { label: 'DD/MM/YYYY', value: 'DD/MM/YYYY' },
  { label: 'MM/DD/YYYY', value: 'MM/DD/YYYY' },
  { label: 'YYYY-MM-DD', value: 'YYYY-MM-DD' },
];

export const LANGUAGE_OPTIONS: Option[] = [{ label: 'English (United States)', value: 'en-US' }];

export const NUMBER_FORMAT_OPTIONS: Option<NumberFormat>[] = [
  { label: '1,234.56', value: '1,234.56' },
  { label: '1.234,56', value: '1.234,56' },
  { label: '1 234,56', value: '1 234,56' },
];

/** Which Intl locale produces each number format. */
export const NUMBER_LOCALES: Record<NumberFormat, string> = {
  '1,234.56': 'en-US',
  '1.234,56': 'de-DE',
  '1 234,56': 'fr-FR',
};

export const displaySettings = signal<DisplaySettings>(DEFAULT_SETTINGS);

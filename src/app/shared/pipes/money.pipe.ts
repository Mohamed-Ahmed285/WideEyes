import { Pipe, PipeTransform } from '@angular/core';

export function formatMoney(value: number | null | undefined, decimals = 0, signed = false): string {
  if (value == null) return '';
  const abs = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(value));
  const sign = value < 0 ? '−' : signed && value > 0 ? '+' : '';
  return `${sign}$${abs}`;
}

/** {{ 1234 | money }} -> $1,234   {{ -100 | money:2 }} -> −$100.00   {{ 80 | money:2:true }} -> +$80.00 */
@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined, decimals = 0, signed = false): string {
    return formatMoney(value, decimals, signed);
  }
}

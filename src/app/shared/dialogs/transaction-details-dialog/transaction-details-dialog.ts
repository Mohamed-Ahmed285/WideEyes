import { Component, computed, inject, input } from '@angular/core';
import { LucidePencil, LucideTrash2 } from '@lucide/angular';
import { findCategory } from '../../../core/constants/categories';
import { DialogService, TxKind } from '../../../core/services/dialog.service';
import { ExpenseService } from '../../../core/services/expense.service';
import { IncomeService } from '../../../core/services/income.service';
import { DialogShell } from '../../components/dialog-shell/dialog-shell';
import { IconBadge } from '../../components/icon-badge/icon-badge';
import { formatMoney } from '../../pipes/money.pipe';
import { formatDay, ordinal } from '../../utils/date.utils';

interface Normalized {
  title: string;
  category: string;
  amount: number; // negative for expenses
  date: string;
  method: string;
  recurring: boolean;
  notes?: string;
}

@Component({
  selector: 'app-transaction-details-dialog',
  imports: [DialogShell, IconBadge, LucidePencil, LucideTrash2],
  template: `
    @if (view(); as v) {
      <app-dialog-shell [eyebrow]="v.eyebrow" title="Transaction details" size="sm" (closed)="dialogs.close()">
        <div class="td__top">
          <app-icon-badge [icon]="v.icon" [tone]="v.tone" [size]="44" />
          <h3 class="td__name">{{ v.title }}</h3>
          <p class="td__amount">{{ v.amount }}</p>
        </div>

        <dl class="td__rows">
          @for (r of v.rows; track r.label) {
            <div><dt>{{ r.label }}</dt><dd>{{ r.value }}</dd></div>
          }
        </dl>
        @if (v.notes) {
          <p class="td__notes">Notes: {{ v.notes }}</p>
        }

        <div class="dlg__footer dlg__footer--row">
          <button type="button" class="btn btn--ghost" (click)="edit()"><svg lucidePencil [size]="15"></svg> Edit</button>
          <button type="button" class="btn btn--ghost" (click)="remove()"><svg lucideTrash2 [size]="15"></svg> Delete</button>
        </div>
      </app-dialog-shell>
    }
  `,
  styles: `
    .td__top { margin-top: 24px; }
    .td__name { margin: 18px 0 0; font-family: var(--font-heading); font-size: 18px; font-weight: 700; }
    .td__amount {
      margin: 14px 0 0; padding-bottom: 20px; border-bottom: 1px solid var(--we-border);
      font-family: var(--font-heading); font-size: 34px; font-weight: 800; letter-spacing: -0.03em;
    }
    .td__rows { margin: 0; }
    .td__rows div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; font-size: 13px; }
    .td__rows dt { color: var(--we-muted); }
    .td__rows dd { margin: 0; text-align: right; }
    .td__notes { margin: 4px 0 0; font-size: 13px; color: var(--we-muted); }
  `,
})
export class TransactionDetailsDialog {
  readonly kind = input.required<TxKind>();
  readonly id = input.required<number>();

  protected readonly dialogs = inject(DialogService);
  private readonly expenses = inject(ExpenseService);
  private readonly incomes = inject(IncomeService);

  private find(): Normalized | null {
    const id = this.id();
    if (this.kind() === 'expense') {
      const e = this.expenses.items().find(x => x.id === id);
      return e
        ? { title: e.title, category: e.category, amount: -e.amount, date: e.date, method: e.paymentMethod, recurring: e.recurring, notes: e.notes }
        : null;
    }
    const i = this.incomes.items().find(x => x.id === id);
    return i
      ? { title: i.source, category: i.category, amount: i.amount, date: i.date, method: i.paymentMethod, recurring: i.recurring, notes: i.notes }
      : null;
  }

  protected readonly view = computed(() => {
    const t = this.find();
    if (!t) return null;
    const meta = findCategory(t.category);
    return {
      eyebrow: `${this.kind()} · ${formatDay(t.date)}`,
      title: t.title,
      icon: meta.icon,
      tone: meta.tone,
      amount: formatMoney(t.amount, 2, true),
      notes: t.notes,
      rows: [
        { label: 'Category', value: t.category },
        { label: 'Payment method', value: t.method },
        { label: 'Date', value: formatDay(t.date) },
        { label: 'Recurring', value: t.recurring ? `Yes · monthly on the ${ordinal(Number(t.date.slice(8)))}` : 'No' },
      ],
    };
  });

  protected edit(): void {
    this.dialogs.open(this.kind() === 'expense' ? 'expense-form' : 'income-form', this.id());
  }

  protected remove(): void {
    this.dialogs.open(this.kind() === 'expense' ? 'expense-delete' : 'income-delete', this.id());
  }
}

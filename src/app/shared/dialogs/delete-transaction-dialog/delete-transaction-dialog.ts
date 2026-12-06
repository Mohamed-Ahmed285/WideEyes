import { Component, computed, inject, input } from '@angular/core';
import { MessageService } from 'primeng/api';
import { DialogService, TxKind } from '../../../core/services/dialog.service';
import { ExpenseService } from '../../../core/services/expense.service';
import { IncomeService } from '../../../core/services/income.service';
import { formatMoney } from '../../pipes/money.pipe';
import { monthName } from '../../utils/date.utils';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-delete-transaction-dialog',
  imports: [ConfirmDialog],
  template: `
    @if (target()) {
      <app-confirm-dialog
        title="Delete transaction?"
        confirmLabel="Delete transaction"
        [message]="message()"
        (confirmed)="confirm()"
        (closed)="dialogs.close()"
      />
    }
  `,
})
export class DeleteTransactionDialog {
  readonly kind = input.required<TxKind>();
  readonly id = input.required<number>();

  protected readonly dialogs = inject(DialogService);
  private readonly expenses = inject(ExpenseService);
  private readonly incomes = inject(IncomeService);
  private readonly messages = inject(MessageService);

  protected readonly target = computed(() => {
    const id = this.id();
    if (this.kind() === 'expense') {
      const e = this.expenses.items().find(x => x.id === id);
      return e ? { name: e.title, amount: e.amount, date: e.date } : null;
    }
    const i = this.incomes.items().find(x => x.id === id);
    return i ? { name: i.source, amount: i.amount, date: i.date } : null;
  });

  protected readonly message = computed(() => {
    const t = this.target();
    if (!t) return '';
    const month = t.date.slice(0, 7);
    const list: { amount: number; date: string }[] =
      this.kind() === 'expense' ? this.expenses.items() : this.incomes.items();
    const before = list.filter(x => x.date.startsWith(month)).reduce((sum, x) => sum + x.amount, 0);
    const noun = this.kind() === 'expense' ? 'expenses' : 'income';

    return (
      `“${t.name}” for ${formatMoney(t.amount, 2)} will be permanently removed. ` +
      `Your ${monthName(month)} ${noun} will change from ${formatMoney(before)} to ${formatMoney(before - t.amount)}.`
    );
  });

  protected confirm(): void {
    try {
      if (this.kind() === 'expense') this.expenses.remove(this.id());
      else this.incomes.remove(this.id());
      this.messages.add({ severity: 'success', summary: 'Transaction deleted', detail: 'Your totals are up to date.', life: 3500 });
      this.dialogs.close();
    } catch {
      this.messages.add({ severity: 'error', summary: 'Something didn’t save', detail: 'Your changes are still here. Please try again.', life: 4500 });
    }
  }
}

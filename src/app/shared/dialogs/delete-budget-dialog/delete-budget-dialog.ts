import { Component, computed, inject, input, signal } from '@angular/core';
import { MessageService } from 'primeng/api';
import { BudgetService } from '../../../core/services/budget.service';
import { DialogService } from '../../../core/services/dialog.service';
import { monthName } from '../../utils/date.utils';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-delete-budget-dialog',
  imports: [ConfirmDialog],
  template: `
    @if (budget()) {
      <app-confirm-dialog
        title="Delete this budget?"
        confirmLabel="Delete budget"
        [message]="message()"
        [pending]="saving()"
        (confirmed)="confirm()"
        (closed)="dialogs.close()"
      />
    }
  `,
})
export class DeleteBudgetDialog {
  readonly id = input.required<string>();

  protected readonly dialogs = inject(DialogService);
  private readonly service = inject(BudgetService);
  private readonly messages = inject(MessageService);

  protected readonly budget = computed(() => this.service.items().find((b) => b.id === this.id()) ?? null);
  protected readonly message = computed(() => {
    const b = this.budget();
    return b
      ? `Your ${monthName(b.month)} budget and all its category limits will be removed. Your expenses stay exactly as they are.`
      : '';
  });
  protected readonly saving = signal(false);

  protected async confirm(): Promise<void> {
    if (this.saving()) return;
    const dialog = this.dialogs.state();
    this.saving.set(true);
    try {
      await this.service.remove(this.id());
      this.messages.add({ severity: 'success', summary: 'Budget deleted', detail: 'Your expenses were not touched.', life: 3500 });
      if (this.dialogs.state() === dialog) this.dialogs.close();
    } catch (error) {
      this.messages.add({ severity: 'error', summary: 'Something didn’t save', detail: error instanceof Error ? error.message : 'Please try again.', life: 4500 });
    } finally {
      this.saving.set(false);
    }
  }
}

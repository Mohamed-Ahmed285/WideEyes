import { Component, computed, inject, input, signal } from '@angular/core';
import { MessageService } from 'primeng/api';
import { DialogService } from '../../../core/services/dialog.service';
import { GoalService } from '../../../core/services/goal.service';
import { formatMoney } from '../../pipes/money.pipe';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-delete-goal-dialog',
  imports: [ConfirmDialog],
  template: `
    @if (goal()) {
      <app-confirm-dialog
        title="Delete this goal?"
        confirmLabel="Delete goal"
        [message]="message()"
        [pending]="saving()"
        (confirmed)="confirm()"
        (closed)="dialogs.close()"
      />
    }
  `,
})
export class DeleteGoalDialog {
  readonly id = input.required<string>();

  protected readonly dialogs = inject(DialogService);
  private readonly service = inject(GoalService);
  private readonly messages = inject(MessageService);

  protected readonly goal = computed(() => this.service.items().find(g => g.id === this.id()) ?? null);

  protected readonly message = computed(() => {
    const g = this.goal();
    if (!g) return '';
    return (
      `“${g.name}” and its contribution history will be removed. ` +
      `Its ${formatMoney(g.currentAmount)} will return to your available balance. Other goals stay unchanged.`
    );
  });

  protected readonly saving = signal(false);

  protected async confirm(): Promise<void> {
    if (this.saving()) return;
    const dialog = this.dialogs.state();
    this.saving.set(true);
    try {
      await this.service.remove(this.id());
      this.messages.add({ severity: 'success', summary: 'Goal deleted', detail: 'Your other goals stay unchanged.', life: 3500 });
      if (this.dialogs.state() === dialog) this.dialogs.close();
    } catch (error) {
      this.messages.add({ severity: 'error', summary: 'Something didn’t save', detail: error instanceof Error ? error.message : 'Please try again.', life: 4500 });
    } finally {
      this.saving.set(false);
    }
  }
}

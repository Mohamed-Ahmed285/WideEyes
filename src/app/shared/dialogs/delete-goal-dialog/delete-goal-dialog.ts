import { Component, computed, inject, input } from '@angular/core';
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
        (confirmed)="confirm()"
        (closed)="dialogs.close()"
      />
    }
  `,
})
export class DeleteGoalDialog {
  readonly id = input.required<number>();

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

  protected confirm(): void {
    try {
      this.service.remove(this.id());
      this.messages.add({ severity: 'success', summary: 'Goal deleted', detail: 'Your other goals stay unchanged.', life: 3500 });
      this.dialogs.close();
    } catch {
      this.messages.add({ severity: 'error', summary: 'Something didn’t save', detail: 'Your changes are still here. Please try again.', life: 4500 });
    }
  }
}

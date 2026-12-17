import { Component, computed, inject } from '@angular/core';
import { DialogService } from '../../../core/services/dialog.service';
import { DeleteGoalDialog } from '../delete-goal-dialog/delete-goal-dialog';
import { DeleteTransactionDialog } from '../delete-transaction-dialog/delete-transaction-dialog';
import { ExpenseFormDialog } from '../expense-form-dialog/expense-form-dialog';
import { GoalContributionDialog } from '../goal-contribution-dialog/goal-contribution-dialog';
import { GoalDetailsDialog } from '../goal-details-dialog/goal-details-dialog';
import { GoalFormDialog } from '../goal-form-dialog/goal-form-dialog';
import { IncomeFormDialog } from '../income-form-dialog/income-form-dialog';
import { TransactionChooserDialog } from '../transaction-chooser-dialog/transaction-chooser-dialog';
import { TransactionDetailsDialog } from '../transaction-details-dialog/transaction-details-dialog';
import { BudgetFormDialog } from '../budget-form-dialog/budget-form-dialog';
import { DeleteBudgetDialog } from '../delete-budget-dialog/delete-budget-dialog';

/** Renders whichever dialog DialogService says is open. Lives once, in the app shell. */
@Component({
  selector: 'app-dialog-host',
  imports: [
    TransactionChooserDialog, ExpenseFormDialog, IncomeFormDialog,
    TransactionDetailsDialog, DeleteTransactionDialog,
    GoalFormDialog, GoalDetailsDialog, GoalContributionDialog, DeleteGoalDialog,BudgetFormDialog,DeleteBudgetDialog,
  ],
  template: `
    @for (s of current(); track s) {
      @switch (s.type) {
        @case ('transaction-chooser') { <app-transaction-chooser-dialog /> }
        @case ('expense-form') { <app-expense-form-dialog [id]="s.id" /> }
        @case ('income-form') { <app-income-form-dialog [id]="s.id" /> }
        @case ('expense-details') { <app-transaction-details-dialog kind="expense" [id]="s.id!" /> }
        @case ('income-details') { <app-transaction-details-dialog kind="income" [id]="s.id!" /> }
        @case ('expense-delete') { <app-delete-transaction-dialog kind="expense" [id]="s.id!" /> }
        @case ('income-delete') { <app-delete-transaction-dialog kind="income" [id]="s.id!" /> }
        @case ('goal-form') { <app-goal-form-dialog [id]="s.id" /> }
        @case ('goal-details') { <app-goal-details-dialog [id]="s.id!" /> }
        @case ('goal-contribution') { <app-goal-contribution-dialog [id]="s.id!" /> }
        @case ('goal-delete') { <app-delete-goal-dialog [id]="s.id!" /> }
        @case ('budget-form') { <app-budget-form-dialog /> }
        @case ('budget-delete') { <app-delete-budget-dialog [id]="s.id!" /> }
      }
    }
  `,
})
export class DialogHost {
  private readonly dialogs = inject(DialogService);

  // A one-item list, tracked by object, so every open() builds a fresh dialog (clean form state).
  protected readonly current = computed(() => {
    const state = this.dialogs.state();
    return state ? [state] : [];
  });
}

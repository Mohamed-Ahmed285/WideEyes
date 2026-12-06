import { Component, inject } from '@angular/core';
import { LucideArrowDownLeft, LucideArrowRight, LucideArrowUpRight } from '@lucide/angular';
import { DialogService } from '../../../core/services/dialog.service';
import { DialogShell } from '../../components/dialog-shell/dialog-shell';
import { IconBadge } from '../../components/icon-badge/icon-badge';

@Component({
  selector: 'app-transaction-chooser-dialog',
  imports: [DialogShell, IconBadge, LucideArrowRight],
  template: `
    <app-dialog-shell eyebrow="New transaction" title="Add Transaction" size="sm" (closed)="dialogs.close()">
      <p class="dlg__sub">What would you like to record?</p>
      <div class="choices">
        <button type="button" class="choice" (click)="dialogs.open('expense-form')">
          <app-icon-badge [icon]="expenseIcon" tone="purple" [size]="40" />
          <span class="choice__text"><strong>Expense</strong><small>Something you spent</small></span>
          <svg lucideArrowRight [size]="16"></svg>
        </button>
        <button type="button" class="choice" (click)="dialogs.open('income-form')">
          <app-icon-badge [icon]="incomeIcon" tone="green" [size]="40" />
          <span class="choice__text"><strong>Income</strong><small>Something you earned</small></span>
          <svg lucideArrowRight [size]="16"></svg>
        </button>
      </div>
    </app-dialog-shell>
  `,
  styles: `
    .choices { display: flex; flex-direction: column; gap: 14px; margin-top: 24px; }
    .choice {
      display: flex; align-items: center; gap: 14px; width: 100%; padding: 18px 20px;
      background: #fff; border: 1px solid var(--we-border); border-radius: 12px;
      font: inherit; text-align: left; cursor: pointer; color: var(--we-ink);
    }
    .choice:hover { border-color: var(--we-ink); }
    .choice__text { flex: 1; display: flex; flex-direction: column; gap: 4px; }
    .choice__text strong { font-size: 15px; }
    .choice__text small { font-size: 12px; color: var(--we-muted); }
  `,
})
export class TransactionChooserDialog {
  protected readonly dialogs = inject(DialogService);
  protected readonly expenseIcon = LucideArrowUpRight;
  protected readonly incomeIcon = LucideArrowDownLeft;
}

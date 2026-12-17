import { Component, computed, inject, input } from '@angular/core';
import { MessageService } from 'primeng/api';
import { LucidePartyPopper, LucidePlus, LucideTarget } from '@lucide/angular';
import { GOAL_ICONS } from '../../../core/constants/categories';
import { goalProgress } from '../../../core/models/goal';
import { DashboardService } from '../../../core/services/dashboard.service';
import { DialogService } from '../../../core/services/dialog.service';
import { GoalService } from '../../../core/services/goal.service';
import { DialogShell } from '../../components/dialog-shell/dialog-shell';
import { IconBadge } from '../../components/icon-badge/icon-badge';
import { formatMoney } from '../../pipes/money.pipe';
import { formatDay, formatShortDay, monthName } from '../../utils/date.utils';

@Component({
  selector: 'app-goal-details-dialog',
  imports: [DialogShell, IconBadge, LucidePlus],
  templateUrl: './goal-details-dialog.html',
  styles: `
    .gd__card { margin-top: 22px; padding: 18px; border: 1px solid var(--we-border); border-radius: 12px; }
    .gd__top { display: flex; align-items: center; gap: 12px; }
    .gd__top strong { display: block; font-size: 14px; }
    .gd__top small { display: block; margin-top: 2px; font-size: 12px; color: var(--we-muted); }
    .gd__amount { display: flex; justify-content: space-between; align-items: baseline; margin: 16px 0 10px; }
    .gd__amount strong { font-family: var(--font-heading); font-size: 28px; font-weight: 800; letter-spacing: -0.03em; }
    .gd__amount span { font-size: 12px; }
    .bar { height: 6px; border-radius: 99px; background: #eee; overflow: hidden; }
    .bar span { display: block; height: 100%; border-radius: inherit; }
    .gd__foot { display: flex; justify-content: space-between; margin-top: 10px; font-size: 11.5px; color: var(--we-muted); }
    .gd__notes { margin: 16px 0 0; font-size: 13px; line-height: 1.6; color: var(--we-muted); white-space: pre-line; }
    .gd__notes strong { display: block; margin-bottom: 4px; font-size: 12px; color: var(--we-ink); }
    .gd__h { margin: 24px 0 4px; font-size: 13px; font-weight: 700; }
    .gd__rows { margin: 0; }
    .gd__rows div { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0; font-size: 12.5px; }
    .gd__rows dt { color: var(--we-muted); }
    .gd__rows dd { margin: 0; text-align: right; }
    .gd__rows--totals { margin-top: 6px; padding-top: 8px; border-top: 1px solid var(--we-border); }

    .gd__add { width: 100%; margin-top: 18px; }
    .gd__pair { display: flex; gap: 12px; margin-top: 12px; }
    .gd__pair .btn { flex: 1; }
    .gd__delete {
      margin-top: 16px; padding: 0; background: none; border: 0; cursor: pointer;
      font: 400 12px var(--font-body); color: var(--we-muted);
    }
    .gd__delete:hover { color: var(--we-danger); text-decoration: underline; }

    .done { margin-top: 22px; }
    .done h3 { margin: 18px 0 0; font-family: var(--font-heading); font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
    .done__notes { margin: 8px 0 0; font-size: 13px; color: var(--we-muted); }
    .done__amount { margin: 18px 0 14px; font-family: var(--font-heading); font-size: 34px; font-weight: 800; letter-spacing: -0.03em; }
    .done__chip {
      display: inline-block; margin: 14px 0 20px; padding: 3px 10px; border-radius: 6px;
      background: #e6f6e6; color: #1f6b1f; font-size: 11px;
    }
    .done__note { margin: 14px 0 0; font-size: 12px; line-height: 1.5; color: var(--we-muted); }
  `,
})
export class GoalDetailsDialog {
  readonly id = input.required<string>();

  protected readonly dialogs = inject(DialogService);
  private readonly service = inject(GoalService);
  private readonly dash = inject(DashboardService);
  private readonly messages = inject(MessageService);

  protected readonly partyIcon = LucidePartyPopper;

  protected readonly view = computed(() => {
    const g = this.service.items().find(x => x.id === this.id());
    if (!g) return null;

    const done = !!g.completedDate;
    const { percent, label } = goalProgress(g.currentAmount, g.targetAmount);
    const remaining = Math.max(0, g.targetAmount - g.currentAmount);
    const sorted = [...g.contributions].sort((a, b) => a.date.localeCompare(b.date));

    const rows: { label: string; amount: string }[] = [];
    if (g.startingAmount > 0) {
      rows.push({
        label: done || !sorted.length ? 'Starting amount' : `Saved before ${monthName(sorted[0].date.slice(0, 7))}`,
        amount: formatMoney(g.startingAmount, 2),
      });
    }
    for (const c of sorted) {
      rows.push({
        label: done
          ? (c.note ?? `${formatShortDay(c.date)} contribution`)
          : `${formatDay(c.date)}${c.note ? ' · ' + c.note : ''}`,
        amount: formatMoney(c.amount, 2, !done),
      });
    }

    return {
      goal: g,
      icon: GOAL_ICONS[g.icon] ?? LucideTarget,
      done,
      percent,
      progressLabel: label,
      remaining,
      dueLabel: formatDay(g.dueDate),
      completedLabel: g.completedDate ? formatDay(g.completedDate) : '',
      rows,
      total: formatMoney(g.currentAmount, 2),
      targetRemaining: `${formatMoney(g.targetAmount)} / ${formatMoney(remaining)}`,
      savingsTotal: formatMoney(this.dash.stats().savings),
    };
  });

  protected contribute(): void { this.dialogs.open('goal-contribution', this.id()); }
  protected edit(): void { this.dialogs.open('goal-form', this.id()); }
  protected remove(): void { this.dialogs.open('goal-delete', this.id()); }

  protected async markComplete(): Promise<void> {
    const goal = this.view()?.goal;
    if (!goal) return;
    try {
      await this.service.markComplete(goal.id);
    } catch (error) {
      this.messages.add({ severity: 'error', summary: 'Could not complete goal', detail: (error as Error).message });
      return;
    }
    this.messages.add({
      severity: 'success',
      summary: 'Goal completed',
      detail: `${goal.name} is now one of your wins.`,
      life: 4000,
    });
    // The dialog stays open and switches to the "You made it happen." view.
  }
}

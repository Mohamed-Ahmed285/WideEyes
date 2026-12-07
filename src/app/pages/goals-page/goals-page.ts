import { Component, computed, inject, viewChild } from '@angular/core';
import { MenuItem, MessageService } from 'primeng/api';
import {
  LucideCircleCheck, LucideEllipsis, LucidePiggyBank, LucidePlus, LucideTarget,
} from '@lucide/angular';

import { Menu } from 'primeng/menu';
import { DialogService } from '../../core/services/dialog.service';
import { GOAL_ICONS } from '../../core/constants/categories';
import { DEFAULT_MONTH } from '../../core/constants/period';
import { Goal, goalProgress } from '../../core/models/goal';
import { GoalService } from '../../core/services/goal.service';
import { IconBadge } from '../../shared/components/icon-badge/icon-badge';
import { StatCard, StatCardData } from '../../shared/components/stat-card/stat-card';
import { MoneyPipe, formatMoney } from '../../shared/pipes/money.pipe';
import { formatDay, formatLongDay, monthName } from '../../shared/utils/date.utils';

type GoalAction = 'contribute' | 'details' | 'edit' | 'delete' | 'menu' | 'view-completed';

@Component({
  selector: 'app-goals-page',
  imports: [MoneyPipe, IconBadge, StatCard, LucidePlus, LucideEllipsis, Menu],
  templateUrl: './goals-page.html',
  styleUrl: './goals-page.css',
})
export class GoalsPage {
  private readonly service = inject(GoalService);
  protected readonly loading = this.service.loading;
  private readonly messages = inject(MessageService);

  /** Adds everything the template needs to a goal. */
  private toView(g: Goal) {
    const { percent, label } = goalProgress(g.currentAmount, g.targetAmount);
    return {
      ...g,
      iconComponent: GOAL_ICONS[g.icon] ?? LucideTarget,
      percent,
      progressLabel: label,
      remaining: Math.max(0, g.targetAmount - g.currentAmount),
      dueLabel: formatDay(g.dueDate),
      completedLabel: g.completedDate ? `Completed ${formatLongDay(g.completedDate)}` : '',
    };
  }

  protected readonly active = computed(() =>
    this.service
      .items()
      .filter(g => !g.completedDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .map(g => this.toView(g)),
  );

  protected readonly completed = computed(() =>
    this.service
      .items()
      .filter(g => g.completedDate)
      .sort((a, b) => b.completedDate!.localeCompare(a.completedDate!))
      .map(g => this.toView(g)),
  );

  // ---------- Summary cards ----------
  protected readonly cards = computed<StatCardData[]>(() => {
    const activeSaved = this.active().reduce((s, g) => s + g.currentAmount, 0);
    const doneSaved = this.completed().reduce((s, g) => s + g.currentAmount, 0);
    const activeCount = this.active().length;
    const doneCount = this.completed().length;

    return [
      {
        label: 'Total Saved',
        value: formatMoney(activeSaved + doneSaved),
        caption: `${formatMoney(activeSaved)} active + ${formatMoney(doneSaved)} completed`,
        icon: LucidePiggyBank,
        tone: 'yellow',
      },
      {
        label: 'Active Goals',
        value: String(activeCount),
        caption: activeCount ? 'Your next chapter is taking shape' : 'Ready for your next goal',
        icon: LucideTarget,
        tone: 'purple',
      },
      {
        label: 'Completed Goals',
        value: String(doneCount),
        caption:
          doneCount === 0
            ? 'Your first win is on its way'
            : doneCount === 1
              ? 'One good reason to celebrate'
              : `${doneCount} good reasons to celebrate`,
        icon: LucideCircleCheck,
        tone: 'green',
      },
    ];
  });

  // ---------- "June contributions: ..." footnote ----------
  protected readonly contributionNote = computed(() => {
    const parts = this.service
      .items()
      .map(g => ({
        name: g.name,
        amount: g.contributions.filter(c => c.date.startsWith(DEFAULT_MONTH)).reduce((s, c) => s + c.amount, 0),
      }))
      .filter(p => p.amount > 0);
    if (!parts.length) return '';

    const total = parts.reduce((s, p) => s + p.amount, 0);
    const list = parts.map(p => `${p.name} ${formatMoney(p.amount)}`).join(' · ');
    return `${monthName(DEFAULT_MONTH)} contributions: ${list} = ${formatMoney(total)}.`;
  });

  // ---------- Actions ----------

  /** Contribute / details / edit / delete / card menu: these open dialogs, added in the Prototype step. */
  private readonly dialogs = inject(DialogService);
  private readonly cardMenu = viewChild.required<Menu>('cardMenu');
  protected cardMenuItems: MenuItem[] = [];

  protected createGoal(): void {
    this.dialogs.open('goal-form');
  }

  protected onAction(kind: GoalAction, id: string, event?: Event): void {
    switch (kind) {
      case 'contribute': this.dialogs.open('goal-contribution', id); break;
      case 'details':
      case 'view-completed': this.dialogs.open('goal-details', id); break;
      case 'edit': this.dialogs.open('goal-form', id); break;
      case 'delete': this.dialogs.open('goal-delete', id); break;
      case 'menu':
        this.cardMenuItems = [
          { label: 'Add contribution', command: () => this.dialogs.open('goal-contribution', id) },
          { label: 'View details', command: () => this.dialogs.open('goal-details', id) },
          { label: 'Edit goal', command: () => this.dialogs.open('goal-form', id) },
          { label: 'Mark complete', command: () => this.markComplete(id) },
          { label: 'Delete goal', styleClass: 'menu-danger', command: () => this.dialogs.open('goal-delete', id) },
        ];
        this.cardMenu().toggle(event!);
        break;
    }
  }

  protected async markComplete(id: string): Promise<void> {
    const goal = this.service.items().find(g => g.id === id);
    if (!goal) return;
    try {
      await this.service.markComplete(id);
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
  }
}

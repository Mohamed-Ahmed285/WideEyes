import { Injectable, inject } from '@angular/core';
import { Budget, BudgetSummary, budgetState } from '../models/budget';
import { ExpenseService } from './expense.service';
import { UserRecords } from './user-records';

@Injectable({ providedIn: 'root' })
export class BudgetService extends UserRecords<Budget> {
  private readonly expenses = inject(ExpenseService);

  constructor() {
    super('budgets');
  }

  forMonth(month: string): Budget | undefined {
    return this.items().find((b) => b.month === month);
  }

  /** الميزانية مقارنةً بالمصروف الفعلي (هنستخدمها في الـ Report كمان). */
  summary(month: string): BudgetSummary | null {
    const budget = this.forMonth(month);
    if (!budget) return null;

    const byCategory = new Map<string, number>();
    let spent = 0;
    for (const e of this.expenses.items()) {
      if (!e.date.startsWith(month)) continue;
      spent += e.amount;
      byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
    }

    const lines = budget.limits.map((l) => {
      const s = byCategory.get(l.category) ?? 0;
      const percent = l.limit > 0 ? (s * 100) / l.limit : 0;
      return { category: l.category, limit: l.limit, spent: s, remaining: l.limit - s, percent, state: budgetState(percent) };
    });

    const percent = budget.total > 0 ? (spent * 100) / budget.total : 0;
    const budgetedSpent = lines.reduce((sum, l) => sum + l.spent, 0);

    return {
      id: budget.id,
      month,
      total: budget.total,
      spent,
      remaining: budget.total - spent,
      percent,
      state: budgetState(percent),
      lines,
      unbudgeted: spent - budgetedSpent,
    };
  }
}

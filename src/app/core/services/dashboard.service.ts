import { Injectable, computed, inject, signal } from '@angular/core';
import { ActivityItem } from '../models/activity';
import { formatMonth, percentChange, previousMonth, shortMonth } from '../../shared/utils/date.utils';
import { AuthService } from './auth.service';
import { ExpenseService } from './expense.service';
import { GoalService } from './goal.service';
import { IncomeService } from './income.service';
import { DEFAULT_MONTH } from '../constants/period';


// Mock account figures until savings tracking exists
const ACCOUNT = { openingBalance: 10000, totalSavings: 9600, movedToSavings: 1460 };

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly expenses = inject(ExpenseService);
  private readonly incomes = inject(IncomeService);
  private readonly goalService = inject(GoalService);
  private readonly auth = inject(AuthService);

  /** Selected month (YYYY-MM). The month picker will change this later. */
  readonly month = signal(DEFAULT_MONTH);
  readonly monthLabel = computed(() => formatMonth(this.month()));
  readonly monthName = computed(() => this.monthLabel().split(' ')[0]);
  readonly year = computed(() => this.month().slice(0, 4));

  readonly firstName = computed(() => this.auth.currentUser()?.name.split(' ')[0] ?? 'there');
  readonly greeting = computed(() => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  });

  private sumExpenses(ym: string): number {
    return this.expenses.items().filter(e => e.date.startsWith(ym)).reduce((s, e) => s + e.amount, 0);
  }
  private sumIncomes(ym: string): number {
    return this.incomes.items().filter(i => i.date.startsWith(ym)).reduce((s, i) => s + i.amount, 0);
  }

  readonly stats = computed(() => {
    const ym = this.month();
    const prev = previousMonth(ym);
    const income = this.sumIncomes(ym);
    const expense = this.sumExpenses(ym);
    const net = income - expense;
    const balance = ACCOUNT.openingBalance + net - ACCOUNT.movedToSavings;
    const count =
      this.expenses.items().filter(e => e.date.startsWith(ym)).length +
      this.incomes.items().filter(i => i.date.startsWith(ym)).length;

    return {
      income,
      expense,
      net,
      balance,
      opening: ACCOUNT.openingBalance,
      balanceChange: balance - ACCOUNT.openingBalance,
      incomeChange: percentChange(income, this.sumIncomes(prev)),
      expenseChange: percentChange(expense, this.sumExpenses(prev)),
      savings: ACCOUNT.totalSavings,
      saved: ACCOUNT.movedToSavings,
      savedRate: income ? (ACCOUNT.movedToSavings * 100) / income : 0,
      spentPercent: income ? Math.round((expense * 100) / income) : 0,
      count,
    };
  });

  /** January up to the selected month, for the bar chart. */
  readonly series = computed(() => {
    const [y, m] = this.month().split('-').map(Number);
    return Array.from({ length: m }, (_, i) => {
      const ym = `${y}-${String(i + 1).padStart(2, '0')}`;
      return { label: shortMonth(ym), income: this.sumIncomes(ym), expense: this.sumExpenses(ym) };
    });
  });

  readonly categories = computed(() => {
    const ym = this.month();
    const totals = new Map<string, number>();
    for (const e of this.expenses.items().filter(x => x.date.startsWith(ym))) {
      totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount);
    }
    const total = this.sumExpenses(ym);
    return [...totals]
      .map(([name, amount]) => ({ name, amount, percent: total ? Math.round((amount * 100) / total) : 0 }))
      .sort((a, b) => b.amount - a.amount);
  });

  readonly recent = computed<ActivityItem[]>(() => {
    const ym = this.month();
    const inc = this.incomes.items()
      .filter(i => i.date.startsWith(ym))
      .map(i => ({ id: `i${i.id}`, title: i.source, category: i.category, date: i.date, amount: i.amount, type: 'income' as const }));
    const exp = this.expenses.items()
      .filter(e => e.date.startsWith(ym))
      .map(e => ({ id: `e${e.id}`, title: e.title, category: e.category, date: e.date, amount: -e.amount, type: 'expense' as const }));
    return [...inc, ...exp].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  });

    readonly goals = computed(() =>
    this.goalService
      .items()
      .filter(g => !g.completedDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 2)
      .map(g => ({
        ...g,
        percent: Math.round((g.currentAmount * 100) / g.targetAmount),
        remaining: g.targetAmount - g.currentAmount,
      })),
  );
}
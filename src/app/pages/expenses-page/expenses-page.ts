import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from 'primeng/select';
import {
  LucideCalendarDays,
  LucideChartNoAxesColumn,
  LucideEllipsisVertical,
  LucideEye,
  LucidePencil,
  LucidePlus,
  LucideReceipt,
  LucideSearch,
  LucideTrash2,
} from '@lucide/angular';
import { EXPENSE_CATEGORIES, findCategory } from '../../core/constants/categories';
import { DEFAULT_MONTH } from '../../core/constants/period';
import { Expense } from '../../core/models/expense';
import { ExpenseService } from '../../core/services/expense.service';
import { IconBadge } from '../../shared/components/icon-badge/icon-badge';
import { Pagination } from '../../shared/components/pagination/pagination';
import { StatCard, StatCardData } from '../../shared/components/stat-card/stat-card';
import { MoneyPipe, formatMoney } from '../../shared/pipes/money.pipe';
import {
  daysInMonth,
  formatDay,
  formatShortDay,
  formatMonth,
  formatPercent,
  monthName,
  percentChange,
  previousMonth,
  shortMonth,
} from '../../shared/utils/date.utils';
import { MenuItem } from 'primeng/api';
import { Menu } from 'primeng/menu';
import { DialogService } from '../../core/services/dialog.service';
import { BudgetService } from '../../core/services/budget.service';

interface Option<T = string> {
  label: string;
  value: T;
}
type SortKey = 'newest' | 'oldest' | 'highest' | 'lowest';

const PAGE_SIZE = 8;

const AMOUNT_OPTIONS: Option[] = [
  { label: 'Any amount', value: 'any' },
  { label: 'Under $100', value: 'under100' },
  { label: '$100 – $500', value: 'mid' },
  { label: 'Over $500', value: 'over500' },
];

const AMOUNT_FILTERS: Record<string, (n: number) => boolean> = {
  any: () => true,
  under100: (n) => n < 100,
  mid: (n) => n >= 100 && n <= 500,
  over500: (n) => n > 500,
};

const SORT_OPTIONS: Option<SortKey>[] = [
  { label: 'Newest first', value: 'newest' },
  { label: 'Oldest first', value: 'oldest' },
  { label: 'Highest amount', value: 'highest' },
  { label: 'Lowest amount', value: 'lowest' },
];

const SORTERS: Record<SortKey, (a: Expense, b: Expense) => number> = {
  newest: (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
  oldest: (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  highest: (a, b) => b.amount - a.amount,
  lowest: (a, b) => a.amount - b.amount,
};

@Component({
  selector: 'app-expenses-page',
  imports: [
    FormsModule,
    Select,
    MoneyPipe,
    IconBadge,
    StatCard,
    Pagination,
    LucidePlus,
    LucideSearch,
    LucideEye,
    LucidePencil,
    LucideTrash2,
    LucideEllipsisVertical,
    Menu,
  ],
  templateUrl: './expenses-page.html',
  styles: `
    .insight {
      margin-top: 24px;
      padding: 24px;
      border-radius: 14px;
      background: var(--we-lavender);
    }
    .insight h2 {
      margin: 0 0 16px;
      font-family: var(--font-heading);
      font-size: 17px;
      font-weight: 700;
    }
    .insight p {
      margin: 0 0 14px;
      font-size: 14px;
      line-height: 1.6;
    }
    .insight .muted {
      margin: 0;
      font-size: 13px;
      color: var(--we-muted);
    }

    .btn--sm { height: 36px; padding: 0 14px; font-size: 13px; }
    .budget { margin-bottom: 24px; }
    .budget__total { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 18px; }
    .budget__label { margin: 0; font-size: 12px; color: var(--we-muted); }
    .budget__amount { margin: 4px 0 0; font-family: var(--font-heading); font-size: 30px; font-weight: 800; letter-spacing: -0.03em; }
    .budget__amount span { font-size: 14px; font-weight: 500; color: var(--we-muted); letter-spacing: 0; }
    .budget__foot { display: flex; justify-content: space-between; margin: 10px 0 0; font-size: 12px; color: var(--we-muted); }
    .chip { padding: 3px 10px; border-radius: 6px; font-size: 11px; white-space: nowrap; }
    .chip--ok { background: #e6f6e6; color: #1f6b1f; }
    .chip--warn { background: #fff1d6; color: #8a5a00; }
    .chip--over { background: #fde8ea; color: #b3261e; }
    .bar { height: 8px; margin-top: 14px; border-radius: 99px; background: #f0f0f0; overflow: hidden; }
    .bar span { display: block; height: 100%; border-radius: inherit; }
    .bar--ok span { background: var(--we-green); }
    .bar--warn span { background: var(--we-peach); }
    .bar--over span { background: var(--we-danger); }
    .budget__lines { list-style: none; margin: 24px 0 0; padding: 20px 0 0; border-top: 1px solid var(--we-border);
      display: grid; grid-template-columns: 1fr 1fr; gap: 20px 32px; }
    .bl { display: flex; gap: 12px; }
    .bl__main { flex: 1; min-width: 0; }
    .bl__row { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; }
    .bl__row span { color: var(--we-muted); }
    .bl .bar { height: 6px; margin-top: 8px; }
    .bl__note { display: block; margin-top: 6px; font-size: 11.5px; color: var(--we-muted); }
    .bl__note--over { color: var(--we-danger); }
    .budget__empty { padding: 28px 0 8px; text-align: center; }
    .budget__empty strong { display: block; font-family: var(--font-heading); font-size: 18px; }
    .budget__empty p { margin: 8px 0 18px; font-size: 13px; color: var(--we-muted); }
    @media (max-width: 639px) { .budget__lines { grid-template-columns: 1fr; } }

  `,
})
export class ExpensesPage {
  private readonly service = inject(ExpenseService);
  protected readonly loading = this.service.loading;

  protected readonly pageSize = PAGE_SIZE;
  protected readonly amountOptions = AMOUNT_OPTIONS;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly categoryOptions: Option[] = [
    { label: 'All categories', value: 'all' },
    ...EXPENSE_CATEGORIES.map((c) => ({ label: c.name, value: c.name })),
  ];

  // ---------- Filter state ----------
  protected readonly query = signal('');
  protected readonly month = signal<string>(DEFAULT_MONTH); // 'all' or YYYY-MM
  protected readonly category = signal('all');
  protected readonly amountRange = signal('any');
  protected readonly sort = signal<SortKey>('newest');
  protected readonly page = signal(1);

  protected readonly monthOptions = computed<Option[]>(() => {
    const months = [...new Set([DEFAULT_MONTH, ...this.service.items().map((e) => e.date.slice(0, 7))])]
      .sort()
      .reverse();
    return [
      { label: 'All months', value: 'all' },
      ...months.map((m) => ({ label: formatMonth(m), value: m })),
    ];
  });

  // Each handler also jumps back to page 1
  protected onQuery(v: string) {
    this.query.set(v);
    this.page.set(1);
  }
  protected onMonth(v: string) {
    this.month.set(v);
    this.page.set(1);
  }
  protected onCategory(v: string) {
    this.category.set(v);
    this.page.set(1);
  }
  protected onAmount(v: string) {
    this.amountRange.set(v);
    this.page.set(1);
  }
  protected onSort(v: SortKey) {
    this.sort.set(v);
    this.page.set(1);
  }

  // ---------- Data ----------
  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const month = this.month();
    const category = this.category();
    const inRange = AMOUNT_FILTERS[this.amountRange()];

    return this.service
      .items()
      .filter(
        (e) =>
          (month === 'all' || e.date.startsWith(month)) &&
          (category === 'all' || e.category === category) &&
          inRange(e.amount) &&
          (!q ||
            e.title.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q) ||
            e.paymentMethod.toLowerCase().includes(q)),
      )
      .sort(SORTERS[this.sort()]);
  });

  protected readonly rows = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.filtered()
      .slice(start, start + PAGE_SIZE)
      .map((e) => {
        const meta = findCategory(e.category);
        const day = formatDay(e.date);
        return {
          ...e,
          icon: meta.icon,
          tone: meta.tone,
          dateLabel: day,
          shortDate: formatShortDay(e.date),
        };
      });
  });

  protected readonly monthTotal = computed(() => {
    const month = this.month();
    return this.service
      .items()
      .filter((e) => month === 'all' || e.date.startsWith(month))
      .reduce((sum, e) => sum + e.amount, 0);
  });

  protected readonly totalLabel = computed(() =>
    this.month() === 'all' ? 'Total' : `${monthName(this.month())} total`,
  );

  // ---------- Stat cards (always about the current month) ----------
  private sumMonth(ym: string): number {
    return this.service
      .items()
      .filter((e) => e.date.startsWith(ym))
      .reduce((s, e) => s + e.amount, 0);
  }

  protected readonly cards = computed<StatCardData[]>(() => {
    const items = this.service.items();
    const months = [...new Set(items.map((e) => e.date.slice(0, 7)))].sort();
    const first = months[0];
    const last = months[months.length - 1];
    const range = months.length
      ? `${shortMonth(first)} – ${shortMonth(last)} ${last.slice(0, 4)} · ${months.length} months`
      : '';

    const cur = DEFAULT_MONTH;
    const prev = previousMonth(cur);
    const curTotal = this.sumMonth(cur);
    const change = percentChange(curTotal, this.sumMonth(prev));
    const days = daysInMonth(cur);

    return [
      {
        label: 'Total Expenses',
        value: formatMoney(items.reduce((s, e) => s + e.amount, 0)),
        caption: range,
        icon: LucideReceipt,
        tone: 'purple',
      },
      {
        label: 'This Month',
        value: formatMoney(curTotal),
        caption: `${monthName(cur)} · ${formatPercent(change)} vs ${monthName(prev)}`,
        icon: LucideCalendarDays,
        tone: 'peach',
      },
      {
        label: 'Daily Average',
        value: formatMoney(curTotal / days, 2),
        caption: `${monthName(cur)} spending ÷ ${days} days`,
        icon: LucideChartNoAxesColumn,
        tone: 'yellow',
      },
    ];
  });

    // ---------- Monthly budget (always about the current month) ----------
  private readonly budgets = inject(BudgetService);
  protected readonly budgetMonthName = monthName(DEFAULT_MONTH);

  protected readonly budget = computed(() => {
    const s = this.budgets.summary(DEFAULT_MONTH);
    if (!s) return null;

    const stateLabel = { ok: 'On track', warn: 'Close to limit', over: 'Over budget' } as const;
    const left = (remaining: number) =>
      remaining >= 0 ? `${formatMoney(remaining)} left` : `${formatMoney(-remaining)} over`;

    return {
      ...s,
      stateLabel: stateLabel[s.state],
      width: Math.min(100, s.percent),
      percentLabel: `${Math.round(s.percent)}% used`,
      remainingLabel: left(s.remaining),
      lines: s.lines.map((l) => {
        const meta = findCategory(l.category);
        return { ...l, icon: meta.icon, tone: meta.tone, width: Math.min(100, l.percent), note: left(l.remaining) };
      }),
    };
  });

  protected openBudget(): void {
    this.dialogs.open('budget-form');
  }

  // ---------- "Your spending, in perspective" ----------
  protected readonly insight = computed(() => {
    const month = this.month();
    if (month === 'all') return null;

    const items = this.service.items().filter((e) => e.date.startsWith(month));
    const total = items.reduce((s, e) => s + e.amount, 0);
    if (!total) return null;

    const byCategory = new Map<string, number>();
    for (const e of items) byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
    const [topName, topAmount] = [...byCategory].sort((a, b) => b[1] - a[1])[0];

    const prev = previousMonth(month);
    const prevTotal = this.sumMonth(prev);
    const diff = total - prevTotal;
    let trend = '';
    if (prevTotal > 0) {
      trend =
        diff < 0
          ? `You spent ${formatMoney(-diff)} less than in ${monthName(prev)}. Keep the habits that work for you.`
          : diff > 0
            ? `You spent ${formatMoney(diff)} more than in ${monthName(prev)}. A small adjustment goes a long way.`
            : `You spent the same as in ${monthName(prev)}. Steady as she goes.`;
    }

    return {
      lead: `${topName} accounts for ${Math.round((topAmount * 100) / total)}% of this month’s expenses. Your other everyday spending totals ${formatMoney(total - topAmount)}.`,
      trend,
    };
  });

  /** View / edit / delete / row menu. These open popups, which we add later. */
  protected onAction(kind: 'view' | 'edit' | 'delete' | 'menu', id: string, event?: Event): void {
    switch (kind) {
      case 'view':
        this.dialogs.open('expense-details', id);
        break;
      case 'edit':
        this.dialogs.open('expense-form', id);
        break;
      case 'delete':
        this.dialogs.open('expense-delete', id);
        break;
      case 'menu':
        this.rowMenuItems = [
          { label: 'View details', command: () => this.dialogs.open('expense-details', id) },
          { label: 'Edit expense', command: () => this.dialogs.open('expense-form', id) },
          {
            label: 'Delete expense',
            styleClass: 'menu-danger',
            command: () => this.dialogs.open('expense-delete', id),
          },
        ];
        this.rowMenu().toggle(event!);
        break;
    }
  }

  private readonly dialogs = inject(DialogService);
  private readonly rowMenu = viewChild.required<Menu>('rowMenu');
  protected rowMenuItems: MenuItem[] = [];

  constructor() {
    // After a delete (or a new filter) the current page may no longer exist: step back.
    effect(() => {
      const last = Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE));
      if (this.page() > last) this.page.set(last);
    });
  }

  protected addExpense(): void {
    this.dialogs.open('expense-form');
  }
}

import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from 'primeng/select';
import {
  LucideArrowDownLeft, LucideEllipsisVertical, LucideEye, LucidePencil,
  LucidePlus, LucideRepeat, LucideSearch, LucideTrash2, LucideWallet,
} from '@lucide/angular';
import { INCOME_CATEGORIES, findCategory } from '../../core/constants/categories';
import { DEFAULT_MONTH } from '../../core/constants/period';
import { Income } from '../../core/models/income';
import { IncomeService } from '../../core/services/income.service';
import { IconBadge } from '../../shared/components/icon-badge/icon-badge';
import { Pagination } from '../../shared/components/pagination/pagination';
import { StatCard, StatCardData } from '../../shared/components/stat-card/stat-card';
import { MoneyPipe, formatMoney } from '../../shared/pipes/money.pipe';
import {
  addOneMonth, formatDay, formatLongDay, formatShortDay, formatMonth, formatPercent, monthName,
  ordinal, percentChange, previousMonth, shortMonth,
} from '../../shared/utils/date.utils';
import { MenuItem } from 'primeng/api';
import { Menu } from 'primeng/menu';
import { DialogService } from '../../core/services/dialog.service';

interface Option<T = string> { label: string; value: T; }
type SortKey = 'newest' | 'oldest' | 'highest' | 'lowest';

const PAGE_SIZE = 8;

const SORT_OPTIONS: Option<SortKey>[] = [
  { label: 'Newest first', value: 'newest' },
  { label: 'Oldest first', value: 'oldest' },
  { label: 'Highest amount', value: 'highest' },
  { label: 'Lowest amount', value: 'lowest' },
];

const SORTERS: Record<SortKey, (a: Income, b: Income) => number> = {
  newest: (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
  oldest: (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  highest: (a, b) => b.amount - a.amount,
  lowest: (a, b) => a.amount - b.amount,
};

@Component({
  selector: 'app-income-page',
  imports: [
    FormsModule, Select, MoneyPipe, IconBadge, StatCard, Pagination,
    LucidePlus, LucideSearch, LucideEye, LucidePencil, LucideTrash2, LucideEllipsisVertical, Menu,
  ],
  templateUrl: './income-page.html',
  styles: `
    .steady__row { display: flex; align-items: center; gap: 16px; margin-top: 24px; }
    .steady__info { flex: 1; min-width: 0; }
    .steady__info strong { display: block; font-size: 15px; }
    .steady__info small { display: block; margin-top: 4px; font-size: 12px; color: var(--we-muted); }
    .steady__amount { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
    .steady__amount strong { font-family: var(--font-heading); font-size: 24px; font-weight: 800; letter-spacing: -0.02em; }
    .chip { padding: 3px 10px; border-radius: 6px; background: #e6f6e6; color: #1f6b1f; font-size: 11px; }
    .steady__note { margin: 20px 0 0; }
  `,
})
export class IncomePage {
  private readonly service = inject(IncomeService);
  protected readonly loading = this.service.loading;

  protected readonly pageSize = PAGE_SIZE;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly sourceOptions: Option[] = [
    { label: 'All sources', value: 'all' },
    ...INCOME_CATEGORIES.map(c => ({ label: c.name, value: c.name })),
  ];

  // ---------- Filter state ----------
  protected readonly query = signal('');
  protected readonly month = signal<string>(DEFAULT_MONTH); // 'all' or YYYY-MM
  protected readonly source = signal('all');
  protected readonly sort = signal<SortKey>('newest');
  protected readonly page = signal(1);

  protected readonly monthOptions = computed<Option[]>(() => {
    const months = [...new Set([DEFAULT_MONTH, ...this.service.items().map(i => i.date.slice(0, 7))])].sort().reverse();
    return [{ label: 'All months', value: 'all' }, ...months.map(m => ({ label: formatMonth(m), value: m }))];
  });

  protected onQuery(v: string) { this.query.set(v); this.page.set(1); }
  protected onMonth(v: string) { this.month.set(v); this.page.set(1); }
  protected onSource(v: string) { this.source.set(v); this.page.set(1); }
  protected onSort(v: SortKey) { this.sort.set(v); this.page.set(1); }

  // ---------- Data ----------
  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const month = this.month();
    const source = this.source();

    return this.service
      .items()
      .filter(
        i =>
          (month === 'all' || i.date.startsWith(month)) &&
          (source === 'all' || i.category === source) &&
          (!q || i.source.toLowerCase().includes(q) || i.category.toLowerCase().includes(q)),
      )
      .sort(SORTERS[this.sort()]);
  });

  protected readonly rows = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.filtered()
      .slice(start, start + PAGE_SIZE)
      .map(i => {
        const meta = findCategory(i.category);
        const day = formatDay(i.date);
        return { ...i, icon: meta.icon, tone: meta.tone, dateLabel: day, shortDate: formatShortDay(i.date) };
      });
  });

  protected readonly monthTotal = computed(() => {
    const month = this.month();
    return this.service
      .items()
      .filter(i => month === 'all' || i.date.startsWith(month))
      .reduce((sum, i) => sum + i.amount, 0);
  });

  protected readonly totalLabel = computed(() =>
    this.month() === 'all' ? 'Total' : `${monthName(this.month())} total`,
  );

  // ---------- Stat cards (always about the current month) ----------
  private sumMonth(ym: string): number {
    return this.service.items().filter(i => i.date.startsWith(ym)).reduce((s, i) => s + i.amount, 0);
  }

  protected readonly cards = computed<StatCardData[]>(() => {
    const items = this.service.items();
    const months = [...new Set(items.map(i => i.date.slice(0, 7)))].sort();
    const first = months[0];
    const last = months[months.length - 1];
    const range = months.length
      ? `${shortMonth(first)} – ${shortMonth(last)} ${last.slice(0, 4)} · ${months.length} months`
      : '';

    const cur = DEFAULT_MONTH;
    const prev = previousMonth(cur);
    const curTotal = this.sumMonth(cur);
    const change = percentChange(curTotal, this.sumMonth(prev));

    const recurring = items.filter(i => i.recurring && i.date.startsWith(cur));
    const recurringSum = recurring.reduce((s, i) => s + i.amount, 0);
    const recurringLabel =
      recurring.length === 1
        ? `Monthly ${recurring[0].category.toLowerCase()}`
        : recurring.length
          ? `${recurring.length} recurring sources`
          : 'No recurring income';
    const share = curTotal ? Math.round((recurringSum * 100) / curTotal) : 0;

    return [
      { label: 'Total Income', value: formatMoney(items.reduce((s, i) => s + i.amount, 0)), caption: range, icon: LucideWallet, tone: 'green' },
      { label: 'This Month', value: formatMoney(curTotal), caption: `${monthName(cur)} · ${formatPercent(change)} vs ${monthName(prev)}`, icon: LucideArrowDownLeft, tone: 'purple' },
      { label: 'Recurring Income', value: formatMoney(recurringSum), caption: recurring.length ? `${recurringLabel} · ${share}% of ${monthName(cur)}` : recurringLabel, icon: LucideRepeat, tone: 'green' },
    ];
  });

  // ---------- "Your steady income" ----------
  protected readonly steady = computed(() => {
    const rows = this.service
      .items()
      .filter(i => i.recurring && i.date.startsWith(DEFAULT_MONTH))
      .map(i => {
        const meta = findCategory(i.category);
        return {
          id: i.id,
          title: i.source,
          category: i.category,
          icon: meta.icon,
          tone: meta.tone,
          amount: i.amount,
          schedule: `Monthly on the ${ordinal(Number(i.date.slice(8)))}`,
          next: addOneMonth(i.date),
        };
      });
    const next = rows.map(r => r.next).sort()[0];
    return { rows, nextLabel: next ? formatLongDay(next) : '' };
  });

  /** View / edit / delete / row menu. These open popups, which we add later. */
  protected onAction(kind: 'view' | 'edit' | 'delete' | 'menu', id: string, event?: Event): void {
    switch (kind) {
      case 'view': this.dialogs.open('income-details', id); break;
      case 'edit': this.dialogs.open('income-form', id); break;
      case 'delete': this.dialogs.open('income-delete', id); break;
      case 'menu':
        this.rowMenuItems = [
          { label: 'View details', command: () => this.dialogs.open('income-details', id) },
          { label: 'Edit income', command: () => this.dialogs.open('income-form', id) },
          { label: 'Delete income', styleClass: 'menu-danger', command: () => this.dialogs.open('income-delete', id) },
        ];
        this.rowMenu().toggle(event!);
        break;
    }
  }

  private readonly dialogs = inject(DialogService);
  private readonly rowMenu = viewChild.required<Menu>('rowMenu');
  protected rowMenuItems: MenuItem[] = [];

  constructor() {
    effect(() => {
      const last = Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE));
      if (this.page() > last) this.page.set(last);
    });
  }

  protected addIncome(): void {
    this.dialogs.open('income-form');
  }

}

import { RouterLink } from '@angular/router';
import { Component, computed, inject, signal } from '@angular/core';
import { UIChart } from 'primeng/chart';
import {
  LucideArrowDownLeft, LucideArrowUpRight, LucideCalendar, LucideEllipsis,
  LucideIcon, LucideLock, LucidePiggyBank, LucidePlus, LucideWallet,LucideDownload,
} from '@lucide/angular';
import { findCategory, GOAL_ICONS } from '../../core/constants/categories';
import { Tone, TONE_HEX } from '../../core/constants/palette';
import { DashboardService } from '../../core/services/dashboard.service';
import { IconBadge } from '../../shared/components/icon-badge/icon-badge';
import { StatCard } from '../../shared/components/stat-card/stat-card';
import { MoneyPipe, currencySymbol, formatMoney } from '../../shared/pipes/money.pipe';
import { formatDay, formatPercent ,formatShortDay } from '../../shared/utils/date.utils';
import { displaySettings } from '../../core/state/display-settings';
import { DialogService } from '../../core/services/dialog.service';
import { MessageService } from 'primeng/api';
import { ReportService } from '../../core/services/report.service';

interface StatCardData {
  label: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  tone: Tone;
}

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink, MoneyPipe, UIChart, IconBadge, StatCard,
    LucidePlus, LucideCalendar, LucideEllipsis, LucideLock, LucideDownload,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private readonly dash = inject(DashboardService);

  protected readonly dialogs = inject(DialogService);
  protected readonly greeting = this.dash.greeting;
  protected readonly firstName = this.dash.firstName;
  protected readonly monthLabel = this.dash.monthLabel;
  protected readonly monthName = this.dash.monthName;
  protected readonly year = this.dash.year;
  protected readonly stats = this.dash.stats;
  protected readonly loading = this.dash.loading;
  protected readonly currency = computed(() => displaySettings().currency);
  private readonly report = inject(ReportService);
  private readonly messages = inject(MessageService);
  protected readonly reporting = signal(false);

  protected readonly cards = computed<StatCardData[]>(() => {
    const s = this.dash.stats();
    return [
      { label: 'Net Income', value: formatMoney(s.net, 0, true), caption: 'Income after expenses this month', icon: LucideWallet, tone: 'yellow' },
      { label: 'Total Income', value: formatMoney(s.income), caption: `${formatPercent(s.incomeChange)} vs last month`, icon: LucideArrowDownLeft, tone: 'green' },
      { label: 'Total Expenses', value: formatMoney(s.expense), caption: `${formatPercent(s.expenseChange)} vs last month`, icon: LucideArrowUpRight, tone: 'purple' },
      { label: 'Goal Savings', value: formatMoney(s.savings), caption: `${formatMoney(s.contributions)} contributed this month`, icon: LucidePiggyBank, tone: 'peach' },
    ];
  });

  // ---------- Income vs Expenses (bar) ----------
  protected readonly barData = computed(() => {
    const series = this.dash.series();
    return {
      labels: series.map(p => p.label),
      datasets: [
        { label: 'Income', data: series.map(p => p.income), backgroundColor: TONE_HEX.green, borderRadius: 3, borderSkipped: false },
        { label: 'Expenses', data: series.map(p => p.expense), backgroundColor: TONE_HEX.purple, borderRadius: 3, borderSkipped: false },
      ],
    };
  });

  protected readonly barOptions = {
    maintainAspectRatio: false,
    categoryPercentage: 0.55,
    barPercentage: 0.9,
    plugins: { legend: { display: false } },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: '#6b6b76',
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          font: (ctx: any) => ({ size: 11, weight: ctx.index === ctx.chart.data.labels.length - 1 ? 'bold' : 'normal' }),
        },
      },
      y: {
        min: 0,
        suggestedMax: 8000,
        grid: { color: '#ececec' },
        border: { display: false },
        ticks: {
          stepSize: 2000,
          color: '#6b6b76',
          font: { size: 11 },
          callback: (v: string | number) => Number(v) === 0 ? `${currencySymbol()}0` : `${currencySymbol()}${Number(v) / 1000}k`,
        },
      },
    },
  };

  // ---------- Spending by category (donut) ----------
  protected readonly categories = computed(() =>
    this.dash.categories().map(c => ({ ...c, color: TONE_HEX[findCategory(c.name).tone] })),
  );

  protected readonly donutData = computed(() => {
    const cats = this.categories();
    return {
      labels: cats.map(c => c.name),
      datasets: [{ data: cats.map(c => c.amount), backgroundColor: cats.map(c => c.color), borderWidth: 2, borderColor: '#fff' }],
    };
  });

  protected readonly donutOptions = {
    maintainAspectRatio: false,
    cutout: '72%',
    plugins: { legend: { display: false } },
  };

  // ---------- Recent transactions & goals ----------
  protected readonly recent = computed(() =>
    this.dash.recent().map(t => {
      const meta = findCategory(t.category);
      const day = formatDay(t.date);
      return { ...t, icon: meta.icon, tone: meta.tone, dateLabel: day, shortDate: formatShortDay(t.date) };
    }),
  );

  protected readonly goals = computed(() =>
    this.dash.goals().map(g => ({ ...g, iconComponent: GOAL_ICONS[g.icon], dueLabel: formatDay(g.dueDate) })),
  );

  // =======================download report -----
   protected async downloadReport(): Promise<void> {
    if (this.reporting()) return;
    if (this.loading()) {
      this.messages.add({ severity: 'info', summary: 'Still loading your records', detail: 'Try again in a moment.', life: 3000 });
      return;
    }

    this.reporting.set(true);
    try {
      await this.report.downloadPdf();
      this.messages.add({ severity: 'success', summary: 'Report downloaded', detail: `Your ${this.monthLabel()} report is ready.`, life: 3500 });
    } catch {
      this.messages.add({ severity: 'error', summary: 'Couldn’t create the report', detail: 'Please try again.', life: 4500 });
    } finally {
      this.reporting.set(false);
    }
  }
}

import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowDownLeft, LucideArrowUpRight, LucideChartPie, LucidePiggyBank,
  LucideReceipt, LucideTarget, LucideWallet,
} from '@lucide/angular';
import { Tone } from '../../core/constants/palette';
import { Eyes } from '../../shared/components/eyes/eyes';
import { IconBadge } from '../../shared/components/icon-badge/icon-badge';
import { StatCard } from '../../shared/components/stat-card/stat-card';

const CHART_MAX = 8000;

@Component({
  selector: 'app-landing',
  imports: [RouterLink, StatCard, IconBadge, Eyes, LucideArrowUpRight],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class Landing {
  protected readonly year = new Date().getFullYear();

  // ---------- Dashboard preview (static sample data, not the user's) ----------
  protected readonly previewStats = [
    { label: 'Total Balance', value: '$12,500', caption: 'Available to spend', icon: LucideWallet, tone: 'yellow' as Tone },
    { label: 'Total Income', value: '$6,800', caption: '+6.3% this month', icon: LucideArrowDownLeft, tone: 'green' as Tone },
    { label: 'Total Expenses', value: '$2,840', caption: '−11.3% this month', icon: LucideArrowUpRight, tone: 'purple' as Tone },
    { label: 'Total Savings', value: '$9,600', caption: 'A little closer to your goals', icon: LucidePiggyBank, tone: 'peach' as Tone },
  ];

  protected readonly yTicks = ['$8k', '$6k', '$4k', '$2k', '$0'];

  protected readonly months = [
    { label: 'Jan', income: 5300, expense: 3250 },
    { label: 'Feb', income: 5600, expense: 2950 },
    { label: 'Mar', income: 5800, expense: 3380 },
    { label: 'Apr', income: 6100, expense: 3100 },
    { label: 'May', income: 6400, expense: 3200 },
    { label: 'Jun', income: 6800, expense: 2840 },
  ].map(m => ({
    ...m,
    incomeHeight: (m.income * 100) / CHART_MAX,
    expenseHeight: (m.expense * 100) / CHART_MAX,
  }));

  // ---------- Sections ----------
  protected readonly features = [
    { title: 'Track Expenses', text: 'From your morning coffee to your monthly rent. Give every expense a place.', icon: LucideReceipt, tone: 'purple' as Tone },
    { title: 'Manage Income', text: 'Salary, side projects, and little extras. See what’s coming in, clearly.', icon: LucideArrowDownLeft, tone: 'green' as Tone },
    { title: 'Set Saving Goals', text: 'Name your next big thing. Build towards it with small, steady steps.', icon: LucideTarget, tone: 'yellow' as Tone },
    { title: 'Understand Spending', text: 'Turn everyday numbers into a picture that actually makes sense.', icon: LucideChartPie, tone: 'peach' as Tone },
  ];

  protected readonly steps = [
    { number: '01', title: 'Track your money', text: 'Add what comes in and what goes out. A few moments is all it takes.' },
    { number: '02', title: 'Understand your habits', text: 'Spot the patterns with simple charts and thoughtfully organized categories.' },
    { number: '03', title: 'Reach your goals', text: 'Give your savings a purpose, and watch your next chapter take shape.' },
  ];

  protected scrollTo(id: string, event: Event): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

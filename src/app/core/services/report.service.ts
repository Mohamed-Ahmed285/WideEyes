import { Injectable, inject } from '@angular/core';
import type { jsPDF } from 'jspdf';
import type { UserOptions } from 'jspdf-autotable';
import { formatDay, todayIso } from '../../shared/utils/date.utils';
import { goalProgress } from '../models/goal';
import { NUMBER_LOCALES, displaySettings } from '../state/display-settings';
import { AuthService } from './auth.service';
import { BudgetService } from './budget.service';
import { DashboardService } from './dashboard.service';
import { GoalService } from './goal.service';

const INK = '#111111';
const MUTED = '#6b6b76';
const LINE = '#e8e8ec';
const GREEN = '#a5e9a5';
const PURPLE = '#bda3e8';
const MARGIN = 16; // mm

/** خطوط الـ PDF القياسية بتدعم Latin-1 بس، فأي حرف تاني (عربي، emoji) بيتحول لـ '?'. */
const safe = (text: string) => text.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '?');

/** نفس إعدادات العملة والأرقام بتاعة التطبيق، لكن بحروف ASCII عشان الـ PDF يرسمها صح. */
function money(value: number, signed = false): string {
  const s = displaySettings();
  const symbol = s.currency === 'USD' ? '$' : `${s.currency} `;
  const abs = new Intl.NumberFormat(NUMBER_LOCALES[s.numberFormat], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(Math.abs(value))
    .replace(/[\u00A0\u202F]/g, ' ');
  const sign = value < 0 ? '-' : signed && value > 0 ? '+' : '';
  return `${sign}${symbol}${abs}`;
}

function niceCeil(value: number): number {
  if (value <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / p) * p;
}

function axisLabel(value: number): string {
  return value >= 1000 ? `${+(value / 1000).toFixed(1)}k` : String(Math.round(value));
}

/** رسم أعمدة Income vs Expenses بإيدينا (من غير صور). */
function drawBars(
  doc: jsPDF, x: number, y: number, w: number, h: number,
  series: { label: string; income: number; expense: number }[],
): void {
  const top = niceCeil(Math.max(0, ...series.flatMap((p) => [p.income, p.expense])));
  const plotX = x + 12;
  const plotW = w - 12;

  doc.setLineWidth(0.2);
  doc.setFontSize(7);
  for (let i = 0; i <= 4; i++) {
    const gy = y + h - (h * i) / 4;
    doc.setDrawColor(LINE);
    doc.line(plotX, gy, x + w, gy);
    doc.setTextColor(MUTED);
    doc.text(axisLabel((top * i) / 4), plotX - 2, gy + 1, { align: 'right' });
  }

  const slot = plotW / Math.max(1, series.length);
  const barW = Math.min(8, slot * 0.34);
  series.forEach((p, i) => {
    const cx = plotX + slot * i + slot / 2;
    const income = (p.income / top) * h;
    const expense = (p.expense / top) * h;
    doc.setFillColor(GREEN);
    doc.rect(cx - barW - 0.4, y + h - income, barW, income, 'F');
    doc.setFillColor(PURPLE);
    doc.rect(cx + 0.4, y + h - expense, barW, expense, 'F');
    doc.setTextColor(MUTED);
    doc.text(p.label, cx, y + h + 5, { align: 'center' });
  });
}

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly dash = inject(DashboardService);
  private readonly budgets = inject(BudgetService);
  private readonly goals = inject(GoalService);
  private readonly auth = inject(AuthService);

  /** تقرير PDF للشهر المعروض في الـ Dashboard. المكتبات بتتحمّل وقت الضغط بس (lazy). */
  async downloadPdf(): Promise<void> {
    const [{ jsPDF: PDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);

    const month = this.dash.month();
    const monthLabel = this.dash.monthLabel();
    const stats = this.dash.stats();
    const series = this.dash.series();
    const categories = this.dash.categories();
    const budget = this.budgets.summary(month);
    const goals = [...this.goals.items()].sort(
      (a, b) => Number(!!a.completedDate) - Number(!!b.completedDate) || a.dueDate.localeCompare(b.dueDate),
    );
    const name = this.auth.currentUser()?.name ?? 'you';

    const doc = new PDF({ unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const contentW = pageW - MARGIN * 2;
    let y = MARGIN;

    const need = (height: number) => {
      if (y + height > pageH - 18) {
        doc.addPage();
        y = MARGIN;
      }
    };

    const heading = (title: string, caption = '') => {
      need(16);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(INK);
      doc.text(title, MARGIN, y);
      if (caption) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(MUTED);
        doc.text(safe(caption), pageW - MARGIN, y, { align: 'right' });
      }
      y += 6;
    };

    const paragraph = (text: string) => {
      need(8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(MUTED);
      doc.text(safe(text), MARGIN, y + 2);
      y += 10;
    };

    const table = (head: string[], body: string[][], numeric: number[], extra: Partial<UserOptions> = {}) => {
      const columnStyles: Record<string, { halign: 'right' }> = {};
      numeric.forEach((c) => (columnStyles[String(c)] = { halign: 'right' }));
      autoTable(doc, {
        startY: y,
        head: [head],
        body,
        theme: 'striped',
        margin: { left: MARGIN, right: MARGIN, bottom: 18 },
        styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.4, textColor: INK },
        headStyles: { fillColor: INK, textColor: '#ffffff', fontStyle: 'bold' },
        alternateRowStyles: { fillColor: '#f6f6f4' },
        columnStyles,
        ...extra,
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;
    };

    const boldLastRow = (rows: number): Partial<UserOptions> => ({
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === rows - 1) data.cell.styles.fontStyle = 'bold';
      },
    });

    // ---------- Header ----------
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(INK);
    doc.text('wide eyes.', MARGIN, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(MUTED);
    doc.text('Financial report', pageW - MARGIN, y + 3, { align: 'right' });
    doc.text(monthLabel, pageW - MARGIN, y + 8.5, { align: 'right' });
    y += 13;
    doc.setDrawColor(LINE);
    doc.line(MARGIN, y, pageW - MARGIN, y);
    y += 6;
    doc.setFontSize(8.5);
    doc.text(safe(`Prepared for ${name} - Generated ${formatDay(todayIso())}`), MARGIN, y);
    y += 8;

    // ---------- Summary ----------
    const boxes: [string, string][] = [
      ['Income', money(stats.income)],
      ['Expenses', money(stats.expense)],
      ['Net income', money(stats.net, true)],
      ['Goal savings', money(stats.savings)],
    ];
    const gap = 4;
    const boxW = (contentW - gap * 3) / 4;
    boxes.forEach(([label, value], i) => {
      const bx = MARGIN + i * (boxW + gap);
      doc.setDrawColor(LINE);
      doc.roundedRect(bx, y, boxW, 22, 2, 2, 'S');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(MUTED);
      doc.text(label, bx + 4, y + 7);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(INK);
      doc.text(value, bx + 4, y + 16);
    });
    y += 28;
    paragraph(`You spent ${stats.spentPercent}% of your income in ${monthLabel}.`);

    // ---------- Income vs Expenses ----------
    heading('Income vs Expenses', this.dash.year());
    need(66);
    drawBars(doc, MARGIN, y + 2, contentW, 46, series);
    y += 56;
    doc.setFontSize(8);
    doc.setFillColor(GREEN);
    doc.rect(MARGIN + 12, y - 2.5, 3, 3, 'F');
    doc.setTextColor(MUTED);
    doc.text('Income', MARGIN + 17, y);
    doc.setFillColor(PURPLE);
    doc.rect(MARGIN + 36, y - 2.5, 3, 3, 'F');
    doc.text('Expenses', MARGIN + 41, y);
    y += 6;
    table(
      ['Month', 'Income', 'Expenses', 'Net'],
      series.map((p) => [p.label, money(p.income), money(p.expense), money(p.income - p.expense, true)]),
      [1, 2, 3],
    );

    // ---------- Spending by category ----------
    heading('Spending by category', monthLabel);
    if (categories.length) {
      table(
        ['Category', 'Amount', 'Share'],
        [
          ...categories.map((c) => [safe(c.name), money(c.amount), `${c.percent}%`]),
          ['Total', money(stats.expense), '100%'],
        ],
        [1, 2],
        boldLastRow(categories.length + 1),
      );
    } else {
      paragraph(`No expenses were recorded for ${monthLabel}.`);
    }

    // ---------- Budget variance ----------
    heading('Budget variance', monthLabel);
    if (budget) {
      const label = { ok: 'On track', warn: 'Close to limit', over: 'Over budget' } as const;
      const rows = [
        ...budget.lines.map((l) => [safe(l.category), money(l.limit), money(l.spent), money(l.remaining), label[l.state]]),
        ['Total budget', money(budget.total), money(budget.spent), money(budget.remaining), label[budget.state]],
      ];
      table(['Category', 'Limit', 'Spent', 'Remaining', 'Status'], rows, [1, 2, 3], boldLastRow(rows.length));
      if (budget.unbudgeted > 0) {
        paragraph(`Plus ${money(budget.unbudgeted)} spent in categories without a limit. Negative remaining means over budget.`);
      } else {
        paragraph('Negative remaining means you went over the limit.');
      }
    } else {
      paragraph(`No budget was set for ${monthLabel}. Create one from the Expenses page.`);
    }

    // ---------- Savings progress ----------
    heading('Savings progress', 'All goals');
    if (goals.length) {
      const today = todayIso();
      table(
        ['Goal', 'Saved', 'Target', 'Progress', 'Due', 'Status'],
        goals.map((g) => [
          safe(g.name),
          money(g.currentAmount),
          money(g.targetAmount),
          goalProgress(g.currentAmount, g.targetAmount).label,
          formatDay(g.dueDate),
          g.completedDate ? 'Completed' : g.dueDate < today ? 'Overdue' : 'Active',
        ]),
        [1, 2, 3],
      );
    } else {
      paragraph('You have no savings goals yet.');
    }

    // ---------- Footer on every page ----------
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(MUTED);
      doc.text(`Wide Eyes - financial report - ${monthLabel}`, MARGIN, pageH - 8);
      doc.text(`Page ${i} of ${pages}`, pageW - MARGIN, pageH - 8, { align: 'right' });
    }

    doc.save(`wide-eyes-report-${month}.pdf`);
  }
}

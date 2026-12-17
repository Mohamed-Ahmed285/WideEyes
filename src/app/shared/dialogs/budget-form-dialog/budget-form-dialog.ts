import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { InputNumber } from 'primeng/inputnumber';
import { EXPENSE_CATEGORIES } from '../../../core/constants/categories';
import { DEFAULT_MONTH } from '../../../core/constants/period';
import { BudgetService } from '../../../core/services/budget.service';
import { DialogService } from '../../../core/services/dialog.service';
import { ExpenseService } from '../../../core/services/expense.service';
import { IncomeService } from '../../../core/services/income.service';
import { NUMBER_LOCALES, displaySettings } from '../../../core/state/display-settings';
import { DialogShell } from '../../components/dialog-shell/dialog-shell';
import { MoneyPipe, formatMoney } from '../../pipes/money.pipe';
import { formatMonth, monthName, previousMonth } from '../../utils/date.utils';

/** مجموع حدود الـ categories ما يزيدش عن الميزانية الإجمالية. */
function limitsWithinTotal(group: AbstractControl): ValidationErrors | null {
  const total = group.get('total')?.value ?? 0;
  const limits = (group.get('limits')?.value ?? []) as (number | null)[];
  const sum = limits.reduce<number>((s, v) => s + (v ?? 0), 0);
  return total > 0 && Math.round(sum * 100) > Math.round(total * 100) ? { overAllocated: true } : null;
}

@Component({
  selector: 'app-budget-form-dialog',
  imports: [ReactiveFormsModule, InputNumber, DialogShell, MoneyPipe],
  templateUrl: './budget-form-dialog.html',
  styles: `
    .bd__limits { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .bd__warn { color: #9a5b00; }
    .bd__preview { margin-top: 20px; padding: 16px 18px; border-radius: 12px; background: var(--we-lavender); }
    .bd__preview.is-over { background: #fde8ea; }
    .bd__preview p { margin: 0 0 12px; font-size: 13px; line-height: 1.5; }
    .bar { height: 6px; border-radius: 99px; background: rgba(255, 255, 255, 0.7); overflow: hidden; }
    .bar span { display: block; height: 100%; border-radius: inherit; background: var(--we-purple); }
    .is-over .bar span { background: var(--we-danger); }
    .bd__delete {
      margin-top: 16px; padding: 0; background: none; border: 0; cursor: pointer;
      font: 400 12px var(--font-body); color: var(--we-muted);
    }
    .bd__delete:hover { color: var(--we-danger); text-decoration: underline; }
    @media (max-width: 639px) { .bd__limits { grid-template-columns: 1fr; } }
  `,
})
export class BudgetFormDialog implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly budgets = inject(BudgetService);
  private readonly expenses = inject(ExpenseService);
  private readonly incomes = inject(IncomeService);
  private readonly messages = inject(MessageService);
  protected readonly dialogs = inject(DialogService);

  protected readonly loading = this.budgets.loading;
  protected readonly monthLabel = formatMonth(DEFAULT_MONTH);
  protected readonly categories = EXPENSE_CATEGORIES;
  protected readonly numberLocale = computed(() => NUMBER_LOCALES[displaySettings().numberFormat]);
  protected readonly currency = computed(() => displaySettings().currency);

  protected readonly existing = computed(() => this.budgets.forMonth(DEFAULT_MONTH));
  protected readonly editing = computed(() => !!this.existing());
  protected readonly prefilledFrom = signal<string | null>(null);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group(
    {
      total: [null as number | null, [Validators.required, Validators.min(1), Validators.max(1_000_000_000)]],
      limits: this.fb.array(
        EXPENSE_CATEGORIES.map(() =>
          this.fb.control<number | null>(null, [Validators.min(0.01), Validators.max(1_000_000_000)]),
        ),
      ),
    },
    { validators: limitsWithinTotal },
  );

  private readonly total = toSignal(this.form.controls.total.valueChanges, {
    initialValue: this.form.controls.total.value,
  });
  private readonly limitValues = toSignal(this.form.controls.limits.valueChanges, {
    initialValue: this.form.controls.limits.value,
  });

  protected get f() {
    return this.form.controls;
  }
  protected limit(i: number) {
    return this.form.controls.limits.at(i);
  }

  // ---------- أرقام مساعدة: الميزانية مبنية على الدخل والمصروف ----------
  protected readonly incomeThisMonth = computed(() =>
    this.incomes.items().filter((i) => i.date.startsWith(DEFAULT_MONTH)).reduce((s, i) => s + i.amount, 0),
  );
  protected readonly lastMonthSpent = computed(() => {
    const prev = previousMonth(DEFAULT_MONTH);
    return this.expenses.items().filter((e) => e.date.startsWith(prev)).reduce((s, e) => s + e.amount, 0);
  });
  protected readonly aboveIncome = computed(() => {
    const income = this.incomeThisMonth();
    return income > 0 && (this.total() ?? 0) > income;
  });

  protected readonly preview = computed(() => {
    const total = this.total() ?? 0;
    const allocated = this.limitValues().reduce<number>((s, v) => s + (v ?? 0), 0);
    const left = total - allocated;
    return {
      text:
        `Allocated ${formatMoney(allocated)} of ${formatMoney(total)} · ` +
        (left >= 0 ? `${formatMoney(left)} unallocated` : `${formatMoney(-left)} over your total`),
      percent: total > 0 ? Math.min(100, (allocated * 100) / total) : 0,
      over: left < 0,
    };
  });

  protected readonly subtitle = computed(() =>
    this.editing()
      ? 'Update your total or any category limit.'
      : this.prefilledFrom()
        ? `Prefilled from ${this.prefilledFrom()}’s budget. Adjust anything you like.`
        : 'Set a total, then (optionally) a limit for each category.',
  );

  ngOnInit(): void {
    const current = this.existing();
    const source = current ?? this.budgets.forMonth(previousMonth(DEFAULT_MONTH));
    if (!source) return;

    if (!current) this.prefilledFrom.set(monthName(source.month));
    this.form.patchValue({ total: source.total });
    this.categories.forEach((c, i) => {
      const found = source.limits.find((l) => l.category === c.name);
      if (found) this.limit(i).setValue(found.limit);
    });
  }

  protected remove(): void {
    const budget = this.existing();
    if (budget) this.dialogs.open('budget-delete', budget.id);
  }

  protected async submit(): Promise<void> {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const round2 = (n: number) => Math.round(n * 100) / 100;
    const v = this.form.getRawValue();
    const data = {
      month: DEFAULT_MONTH,
      total: round2(v.total ?? 0),
      limits: this.categories
        .map((c, i) => ({ category: c.name, limit: round2(v.limits[i] ?? 0) }))
        .filter((l) => l.limit > 0),
    };

    const dialog = this.dialogs.state();
    this.saving.set(true);
    try {
      const current = this.budgets.forMonth(DEFAULT_MONTH); // نتأكد وقت الحفظ عشان ما نكررش الشهر
      if (current) await this.budgets.update(current.id, data);
      else await this.budgets.add(data);

      this.messages.add({ severity: 'success', summary: 'Budget saved', detail: 'Your spending is now measured against it.', life: 3500 });
      if (this.dialogs.state() === dialog) this.dialogs.close();
    } catch (error) {
      this.messages.add({ severity: 'error', summary: 'Something didn’t save', detail: error instanceof Error ? error.message : 'Please try again.', life: 4500 });
    } finally {
      this.saving.set(false);
    }
  }
}

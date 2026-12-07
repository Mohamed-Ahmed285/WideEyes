import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { Checkbox } from 'primeng/checkbox';
import { DatePicker } from 'primeng/datepicker';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import { EXPENSE_CATEGORIES } from '../../../core/constants/categories';
import { PAYMENT_METHODS, PaymentMethod } from '../../../core/models/expense';
import { DialogService } from '../../../core/services/dialog.service';
import { ExpenseService } from '../../../core/services/expense.service';
import { NUMBER_LOCALES, displaySettings } from '../../../core/state/display-settings';
import { DialogShell } from '../../components/dialog-shell/dialog-shell';
import { dateToIso, datePickerFormat, defaultEntryDate, isoToDate } from '../../utils/date.utils';

@Component({
  selector: 'app-expense-form-dialog',
  imports: [ReactiveFormsModule, InputText, InputNumber, Select, DatePicker, Textarea, Checkbox, DialogShell],
  templateUrl: './expense-form-dialog.html',
})
export class ExpenseFormDialog implements OnInit {
  /** Set when editing an existing expense. */
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ExpenseService);
  private readonly messages = inject(MessageService);
  protected readonly dialogs = inject(DialogService);

  protected readonly editing = computed(() => this.id() !== undefined);
  protected readonly categoryOptions = EXPENSE_CATEGORIES.map(c => ({ label: c.name, value: c.name }));
  protected readonly methodOptions = PAYMENT_METHODS.map(m => ({ label: m, value: m }));
  protected readonly dateFormat = computed(() => datePickerFormat());
  protected readonly numberLocale = computed(() => NUMBER_LOCALES[displaySettings().numberFormat]);
  protected readonly currency = computed(() => displaySettings().currency);

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01), Validators.max(1_000_000_000)]],
    category: ['', Validators.required],
    date: [isoToDate(defaultEntryDate()) as Date | null, Validators.required],
    paymentMethod: ['', Validators.required],
    notes: ['', Validators.maxLength(200)],
    recurring: [false],
  });

  protected get f() {
    return this.form.controls;
  }

  ngOnInit(): void {
    const id = this.id();
    if (id === undefined) return;

    const expense = this.service.items().find(e => e.id === id);
    if (!expense) {
      this.dialogs.close();
      return;
    }
    this.form.patchValue({
      title: expense.title,
      amount: expense.amount,
      category: expense.category,
      date: isoToDate(expense.date),
      paymentMethod: expense.paymentMethod,
      notes: expense.notes ?? '',
      recurring: expense.recurring,
    });
  }

  protected readonly saving = signal(false);

  protected async submit(): Promise<void> {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const data = {
      title: (v.title ?? '').trim(),
      category: v.category ?? '',
      amount: Math.round((v.amount ?? 0) * 100) / 100,
      date: dateToIso(v.date as Date),
      paymentMethod: v.paymentMethod as PaymentMethod,
      recurring: !!v.recurring,
      notes: v.notes?.trim() ?? '',
    };

    const dialog = this.dialogs.state();
    this.saving.set(true);
    try {
      const id = this.id();
      if (id === undefined) await this.service.add(data);
      else await this.service.update(id, data);

      this.messages.add({ severity: 'success', summary: 'Expense saved', detail: 'Your totals are up to date.', life: 3500 });
      if (this.dialogs.state() === dialog) this.dialogs.close();
    } catch (error) {
      this.messages.add({ severity: 'error', summary: 'Something didn’t save', detail: error instanceof Error ? error.message : 'Please try again.', life: 4500 });
    } finally {
      this.saving.set(false);
    }
  }
}

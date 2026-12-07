import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { Checkbox } from 'primeng/checkbox';
import { DatePicker } from 'primeng/datepicker';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import { INCOME_CATEGORIES } from '../../../core/constants/categories';
import { DialogService } from '../../../core/services/dialog.service';
import { IncomeService } from '../../../core/services/income.service';
import { NUMBER_LOCALES, displaySettings } from '../../../core/state/display-settings';
import { DialogShell } from '../../components/dialog-shell/dialog-shell';
import { dateToIso, datePickerFormat, defaultEntryDate, isoToDate, ordinal } from '../../utils/date.utils';

@Component({
  selector: 'app-income-form-dialog',
  imports: [ReactiveFormsModule, InputText, InputNumber, Select, DatePicker, Textarea, Checkbox, DialogShell],
  templateUrl: './income-form-dialog.html',
})
export class IncomeFormDialog implements OnInit {
  /** Set when editing an existing income. */
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly service = inject(IncomeService);
  private readonly messages = inject(MessageService);
  protected readonly dialogs = inject(DialogService);

  protected readonly editing = computed(() => this.id() !== undefined);
  protected readonly categoryOptions = INCOME_CATEGORIES.map(c => ({ label: c.name, value: c.name }));
  protected readonly dateFormat = computed(() => datePickerFormat());
  protected readonly numberLocale = computed(() => NUMBER_LOCALES[displaySettings().numberFormat]);
  protected readonly currency = computed(() => displaySettings().currency);

  protected readonly form = this.fb.group({
    source: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01), Validators.max(1_000_000_000)]],
    category: ['', Validators.required],
    date: [isoToDate(defaultEntryDate()) as Date | null, Validators.required],
    notes: ['', Validators.maxLength(200)],
    recurring: [false],
    frequency: ['monthly'], // only monthly is supported for now
  });

  private readonly dateValue = toSignal(this.form.controls.date.valueChanges, {
    initialValue: this.form.controls.date.value,
  });
  protected readonly recurring = toSignal(this.form.controls.recurring.valueChanges, {
    initialValue: this.form.controls.recurring.value,
  });

  /** "Monthly on the 1st": follows the chosen date. */
  protected readonly frequencyOptions = computed(() => {
    const d = this.dateValue();
    return [{ label: `Monthly on the ${ordinal(d ? d.getDate() : 1)}`, value: 'monthly' }];
  });

  protected get f() {
    return this.form.controls;
  }

  ngOnInit(): void {
    const id = this.id();
    if (id === undefined) return;

    const income = this.service.items().find(i => i.id === id);
    if (!income) {
      this.dialogs.close();
      return;
    }
    this.form.patchValue({
      source: income.source,
      amount: income.amount,
      category: income.category,
      date: isoToDate(income.date),
      notes: income.notes ?? '',
      recurring: income.recurring,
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
    const id = this.id();
    const existing = id === undefined ? undefined : this.service.items().find(i => i.id === id);

    const data = {
      source: (v.source ?? '').trim(),
      category: v.category ?? '',
      amount: Math.round((v.amount ?? 0) * 100) / 100,
      date: dateToIso(v.date as Date),
      paymentMethod: existing?.paymentMethod ?? ('Bank transfer' as const),
      recurring: !!v.recurring,
      notes: v.notes?.trim() ?? '',
    };

    const dialog = this.dialogs.state();
    this.saving.set(true);
    try {
      if (id === undefined) await this.service.add(data);
      else await this.service.update(id, data);

      this.messages.add({ severity: 'success', summary: 'Income saved', detail: 'Your totals are up to date.', life: 3500 });
      if (this.dialogs.state() === dialog) this.dialogs.close();
    } catch (error) {
      this.messages.add({ severity: 'error', summary: 'Something didn’t save', detail: error instanceof Error ? error.message : 'Please try again.', life: 4500 });
    } finally {
      this.saving.set(false);
    }
  }
}

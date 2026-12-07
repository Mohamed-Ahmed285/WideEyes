import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import {
  AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators,
} from '@angular/forms';
import { MessageService } from 'primeng/api';
import { DatePicker } from 'primeng/datepicker';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { LucideDynamicIcon } from '@lucide/angular';
import { GOAL_CHOICES, GOAL_ICONS } from '../../../core/constants/categories';
import { DialogService } from '../../../core/services/dialog.service';
import { GoalService } from '../../../core/services/goal.service';
import { NUMBER_LOCALES, displaySettings } from '../../../core/state/display-settings';
import { DialogShell } from '../../components/dialog-shell/dialog-shell';
import { dateToIso, datePickerFormat, isoToDate } from '../../utils/date.utils';

/** The starting amount can't be more than the target. */
function startingWithinTarget(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startingAmount');
  const target = group.get('targetAmount');
  if (!start || !target || start.disabled) return null;
  return (start.value ?? 0) > (target.value ?? Infinity) ? { startingTooHigh: true } : null;
}

@Component({
  selector: 'app-goal-form-dialog',
  imports: [ReactiveFormsModule, InputText, InputNumber, DatePicker, Textarea, LucideDynamicIcon, DialogShell],
  templateUrl: './goal-form-dialog.html',
})
export class GoalFormDialog implements OnInit {
  /** Set when editing an existing goal. */
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly service = inject(GoalService);
  private readonly messages = inject(MessageService);
  protected readonly dialogs = inject(DialogService);

  protected readonly choices = GOAL_CHOICES;
  protected readonly icons = GOAL_ICONS;

  protected readonly goal = computed(() => {
    const id = this.id();
    return id === undefined ? null : (this.service.items().find(g => g.id === id) ?? null);
  });
  protected readonly editing = computed(() => this.id() !== undefined);
  protected readonly eyebrow = computed(() =>
    this.editing() ? `Edit · ${this.goal()?.name ?? ''}` : 'Create · Your next chapter',
  );

  protected readonly dateFormat = computed(() => datePickerFormat());
  protected readonly numberLocale = computed(() => NUMBER_LOCALES[displaySettings().numberFormat]);
  protected readonly currency = computed(() => displaySettings().currency);

  /** Edit mode shows the current savings as read-only text. */
  protected readonly savedText = computed(() => {
    const g = this.goal();
    return g
      ? new Intl.NumberFormat(this.numberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(g.currentAmount)
      : '';
  });

  protected readonly form = this.fb.group(
    {
      name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(40)]],
      targetAmount: [null as number | null, [Validators.required, Validators.min(1), Validators.max(1_000_000_000)]],
      startingAmount: [0 as number | null, [Validators.min(0)]],
      dueDate: [null as Date | null, Validators.required],
      icon: ['laptop', Validators.required],
      notes: ['', Validators.maxLength(200)],
    },
    { validators: startingWithinTarget },
  );

  protected get f() {
    return this.form.controls;
  }

  ngOnInit(): void {
    if (!this.editing()) return;

    const g = this.goal();
    if (!g) {
      this.dialogs.close();
      return;
    }
    this.form.patchValue({
      name: g.name,
      targetAmount: g.targetAmount,
      startingAmount: g.startingAmount,
      dueDate: isoToDate(g.dueDate),
      icon: g.icon,
      notes: g.notes ?? '',
    });
    this.f.startingAmount.disable(); // savings only change through contributions
  }

  protected readonly saving = signal(false);

  protected async submit(): Promise<void> {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const existing = this.goal();
    if (this.editing() && !existing) return;
    const choice = GOAL_CHOICES.find(c => c.icon === v.icon);
    const round2 = (n: number) => Math.round(n * 100) / 100;

    const common = {
      name: (v.name ?? '').trim(),
      icon: v.icon ?? 'laptop',
      tone: choice?.tone ?? existing?.tone ?? 'purple',
      targetAmount: round2(v.targetAmount ?? 0),
      dueDate: dateToIso(v.dueDate as Date),
      notes: v.notes?.trim() ?? '',
    };

    const dialog = this.dialogs.state();
    this.saving.set(true);
    try {
      if (existing) {
        await this.service.update(existing.id, common);
        this.messages.add({ severity: 'success', summary: 'Goal updated', detail: 'Your changes are saved.', life: 3500 });
      } else {
        const start = Math.max(0, round2(v.startingAmount ?? 0));
        await this.service.add({ ...common, startingAmount: start, currentAmount: start, contributions: [] });
        this.messages.add({ severity: 'success', summary: 'Goal created', detail: 'Your next chapter starts here.', life: 3500 });
      }
      if (this.dialogs.state() === dialog) this.dialogs.close();
    } catch (error) {
      this.messages.add({ severity: 'error', summary: 'Something didn’t save', detail: error instanceof Error ? error.message : 'Please try again.', life: 4500 });
    } finally {
      this.saving.set(false);
    }
  }
}

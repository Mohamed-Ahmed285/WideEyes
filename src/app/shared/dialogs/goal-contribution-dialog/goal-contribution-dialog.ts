import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { DatePicker } from 'primeng/datepicker';
import { InputNumber } from 'primeng/inputnumber';
import { Textarea } from 'primeng/textarea';
import { LucideTarget } from '@lucide/angular';
import { GOAL_ICONS } from '../../../core/constants/categories';
import { goalProgress } from '../../../core/models/goal';
import { DialogService } from '../../../core/services/dialog.service';
import { GoalService } from '../../../core/services/goal.service';
import { NUMBER_LOCALES, displaySettings } from '../../../core/state/display-settings';
import { DialogShell } from '../../components/dialog-shell/dialog-shell';
import { IconBadge } from '../../components/icon-badge/icon-badge';
import { formatMoney } from '../../pipes/money.pipe';
import { dateToIso, datePickerFormat, defaultEntryDate, isoToDate } from '../../utils/date.utils';

@Component({
  selector: 'app-goal-contribution-dialog',
  imports: [ReactiveFormsModule, InputNumber, DatePicker, Textarea, DialogShell, IconBadge],
  templateUrl: './goal-contribution-dialog.html',
  styles: `
    .gc__goal { display: flex; align-items: center; gap: 14px; margin-top: 22px; }
    .gc__goal strong { display: block; font-size: 15px; }
    .gc__goal small { display: block; margin-top: 3px; font-size: 12px; color: var(--we-muted); }
    .gc__preview { margin-top: 20px; padding: 16px 18px; border-radius: 12px; background: var(--we-lavender); }
    .gc__preview p { margin: 0 0 12px; font-size: 13px; line-height: 1.5; }
    .bar { height: 6px; border-radius: 99px; background: rgba(255, 255, 255, 0.7); overflow: hidden; }
    .bar span { display: block; height: 100%; border-radius: inherit; }
  `,
})
export class GoalContributionDialog {
  readonly id = input.required<string>();

  private readonly fb = inject(FormBuilder);
  private readonly service = inject(GoalService);
  private readonly messages = inject(MessageService);
  protected readonly dialogs = inject(DialogService);

  protected readonly goal = computed(() => this.service.items().find(g => g.id === this.id()) ?? null);
  protected readonly dateFormat = computed(() => datePickerFormat());
  protected readonly numberLocale = computed(() => NUMBER_LOCALES[displaySettings().numberFormat]);
  protected readonly currency = computed(() => displaySettings().currency);

  protected readonly form = this.fb.group({
    amount: [null as number | null, [Validators.required, Validators.min(0.01), Validators.max(1_000_000_000)]],
    date: [isoToDate(defaultEntryDate()) as Date | null, Validators.required],
    notes: ['', Validators.maxLength(200)],
  });

  private readonly amount = toSignal(this.form.controls.amount.valueChanges, {
    initialValue: this.form.controls.amount.value,
  });

  protected get f() {
    return this.form.controls;
  }

  /** What the goal looks like now, and the live "after contribution" preview. */
  protected readonly summary = computed(() => {
    const g = this.goal();
    if (!g) return null;
    const after = g.currentAmount + Math.max(0, this.amount() ?? 0);
    const { percent, label } = goalProgress(after, g.targetAmount);
    const remaining = Math.max(0, g.targetAmount - after);

    return {
      icon: GOAL_ICONS[g.icon] ?? LucideTarget,
      before: `${formatMoney(g.currentAmount)} saved before this contribution · Target ${formatMoney(g.targetAmount)}`,
      preview:
        `After contribution: ${formatMoney(after)} saved · ${label} funded · ` +
        (remaining > 0 ? `${formatMoney(remaining)} remaining` : 'goal reached'),
      percent,
    };
  });

  protected readonly saving = signal(false);

  protected async submit(): Promise<void> {
    if (this.saving()) return;
    const g = this.goal();
    if (!g) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const amount = Math.round((v.amount ?? 0) * 100) / 100;

    const dialog = this.dialogs.state();
    this.saving.set(true);
    try {
      const saved = await this.service.contribute(g.id, {
        amount,
        date: dateToIso(v.date as Date),
        note: v.notes?.trim() || undefined,
      });
      const { label } = goalProgress(saved.currentAmount, saved.targetAmount);
      this.messages.add({
        severity: 'success',
        summary: `${formatMoney(amount, 2)} closer to ${saved.name}.`,
        detail: `Contribution added. You’re now ${label} of the way there.`,
        life: 4000,
      });
      if (this.dialogs.state() === dialog) this.dialogs.close();
    } catch (error) {
      this.messages.add({ severity: 'error', summary: 'Something didn’t save', detail: error instanceof Error ? error.message : 'Please try again.', life: 4500 });
    } finally {
      this.saving.set(false);
    }
  }
}

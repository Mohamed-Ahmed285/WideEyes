import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from 'primeng/inputtext';
import { LucideTriangleAlert } from '@lucide/angular';
import { DialogShell } from '../../components/dialog-shell/dialog-shell';

@Component({
  selector: 'app-confirm-dialog',
  imports: [FormsModule, InputText, DialogShell, LucideTriangleAlert],
  template: `
    <app-dialog-shell eyebrow="Destructive confirmation" [title]="title()" size="sm" (closed)="closed.emit()">
      <span class="cd__icon"><svg lucideTriangleAlert [size]="18"></svg></span>
      <p class="cd__msg">{{ message() }}</p>

      @if (requireText()) {
        <div class="we-field cd__field">
          <label class="we-label" for="confirm-text">Type {{ requireText() }} to confirm</label>
          <input pInputText id="confirm-text" autocomplete="off" [ngModel]="typed()" (ngModelChange)="typed.set($event)" />
        </div>
      }

      <div class="dlg__footer dlg__footer--stack">
        <button type="button" class="btn btn--ghost" (click)="closed.emit()">Cancel</button>
        <button type="button" class="btn btn--danger" [disabled]="pending() || !canConfirm()" (click)="confirmed.emit()">
          {{ pending() ? 'Deleting…' : confirmLabel() }}
        </button>
      </div>
    </app-dialog-shell>
  `,
  styles: `
    .cd__icon {
      display: grid; place-items: center; width: 36px; height: 36px; margin-top: 20px;
      border-radius: 50%; background: #ffb3bd; color: var(--we-ink);
    }
    .cd__msg { margin: 18px 0 0; font-size: 13.5px; line-height: 1.6; color: var(--we-ink); }
    .cd__field { margin: 20px 0 0; }
    .cd__field input { width: 100%; }
  `,
})
export class ConfirmDialog {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly pending = input(false);
  readonly confirmLabel = input('Delete');
  /** When set, the person must type this exact text before the button works (e.g. DELETE). */
  readonly requireText = input('');

  readonly confirmed = output<void>();
  readonly closed = output<void>();

  protected readonly typed = signal('');
  protected readonly canConfirm = computed(() => !this.requireText() || this.typed() === this.requireText());
}

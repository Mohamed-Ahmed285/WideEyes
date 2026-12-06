import { Component, computed, input, output } from '@angular/core';
import { Dialog } from 'primeng/dialog';
import { LucideX } from '@lucide/angular';
import { isMobile } from '../../utils/viewport';

@Component({
  selector: 'app-dialog-shell',
  imports: [Dialog, LucideX],
  template: `
    <p-dialog
      [visible]="true"
      (visibleChange)="onVisibleChange($event)"
      [modal]="true"
      [showHeader]="false"
      [dismissableMask]="true"
      [closeOnEscape]="true"
      [draggable]="false"
      [resizable]="false"
      [blockScroll]="true"
      [position]="position()"
      [style]="{ width: width() }"
      styleClass="we-dialog"
    >
      <header class="dlg__head">
        <div>
          @if (eyebrow()) {
            <span class="dlg__eyebrow">{{ eyebrow() }}</span>
          }
          <h2 class="dlg__title">{{ title() }}</h2>
        </div>
        <button type="button" class="dlg__close" aria-label="Close" (click)="closed.emit()">
          <svg lucideX [size]="18"></svg>
        </button>
      </header>
      @if (subtitle()) {
        <p class="dlg__sub">{{ subtitle() }}</p>
      }
      <ng-content />
    </p-dialog>
  `,
})
export class DialogShell {
  readonly eyebrow = input('');
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly size = input<'sm' | 'md'>('md');
  readonly closed = output<void>();

  protected readonly width = computed(() => (this.size() === 'sm' ? '440px' : '580px'));
  protected readonly position = computed<'bottom' | 'center'>(() => (isMobile() ? 'bottom' : 'center'));

  protected onVisibleChange(visible: boolean): void {
    if (!visible) this.closed.emit(); // Esc key or click on the dark backdrop
  }
}

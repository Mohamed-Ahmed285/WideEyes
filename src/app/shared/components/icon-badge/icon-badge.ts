import { Component, computed, input } from '@angular/core';
import { LucideDynamicIcon, LucideIcon } from '@lucide/angular';
import { Tone } from '../../../core/constants/palette';

@Component({
  selector: 'app-icon-badge',
  imports: [LucideDynamicIcon],
  template: `
    <span class="badge" [class]="'tone-' + tone()" [style.width.px]="size()" [style.height.px]="size()">
      <svg [lucideIcon]="icon()" [size]="iconSize()"></svg>
    </span>
  `,
  styles: `
    :host { display: inline-flex; }
    .badge { display: grid; place-items: center; border-radius: 50%; color: var(--we-ink); flex-shrink: 0; }
  `,
})
export class IconBadge {
  readonly icon = input.required<LucideIcon>();
  readonly tone = input<Tone>('purple');
  readonly size = input(40);
  protected readonly iconSize = computed(() => Math.round(this.size() * 0.45));
}
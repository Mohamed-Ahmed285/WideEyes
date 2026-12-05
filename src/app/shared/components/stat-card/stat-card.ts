import { Component, input } from '@angular/core';
import { LucideIcon } from '@lucide/angular';
import { Tone } from '../../../core/constants/palette';
import { IconBadge } from '../icon-badge/icon-badge';
export interface StatCardData {
  label: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  tone: Tone;
}
@Component({
  selector: 'app-stat-card',
  imports: [IconBadge],
  template: `
    <article class="stat">
      <div class="stat__head">
        <span class="stat__label">{{ label() }}</span>
        <app-icon-badge [icon]="icon()" [tone]="tone()" [size]="30" />
      </div>
      <div class="stat__value">{{ value() }}</div>
      <p class="stat__caption">{{ caption() }}</p>
    </article>
  `,
  styles: `
    :host { display: block; }
    .stat {
      background: #fff; border: 1px solid var(--we-border); border-radius: 14px;
      padding: 20px 20px 18px; height: 100%;
    }
    .stat__head { display: flex; justify-content: space-between; align-items: center; }
    .stat__label { font-size: 13px; color: var(--we-muted); }
    .stat__value {
      font-family: var(--font-heading); font-weight: 800; font-size: 30px;
      letter-spacing: -0.03em; margin: 22px 0 12px;
    }
    .stat__caption { margin: 0; font-size: 11.5px; color: var(--we-muted); line-height: 1.5; }
    @media (max-width: 639px) {
      .stat { padding: 16px; }
      .stat__value { font-size: 24px; margin: 16px 0 8px; }
    }
  `,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly caption = input('');
  readonly icon = input.required<LucideIcon>();
  readonly tone = input<Tone>('yellow');
}
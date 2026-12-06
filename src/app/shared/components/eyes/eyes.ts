import { Component, computed, input } from '@angular/core';

/** The two "wide eyes" from the brand. `width` is the width of one eye in px. */
@Component({
  selector: 'app-eyes',
  template: `
    <span class="eyes" [style.gap.px]="gap()" aria-hidden="true">
      @for (n of eyes; track n) {
      <span class="eye" [style.width.px]="width()" [style.height.px]="height()" [style.border-width.px]="border()">
        <i [style.width.px]="pupilW()" [style.height.px]="pupilH()"></i>
      </span>
      }
    </span>
  `,
  styles: `
    :host { display: inline-flex; }
    .eyes { display: inline-flex; }
    .eye {
      display: grid; place-items: center; background: #fff;
      border: solid var(--we-ink); border-radius: 999px;
    }
    i { display: block; background: var(--we-ink); border-radius: 50%; }
  `,
})
export class Eyes {
  readonly width = input(64);

  protected readonly eyes = [0, 1];
  protected readonly height = computed(() => Math.round(this.width() * 0.66));
  protected readonly border = computed(() => Math.max(2, Math.round(this.width() / 32)));
  protected readonly gap = computed(() => Math.round(this.width() * 0.1));
  protected readonly pupilW = computed(() => Math.round(this.width() * 0.25));
  protected readonly pupilH = computed(() => Math.round(this.width() * 0.40));
}

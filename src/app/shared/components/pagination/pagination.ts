import { Component, computed, input, model } from '@angular/core';

@Component({
  selector: 'app-pagination',
  template: `
    <div class="pg">
      <span class="pg__info">Showing {{ from() }}–{{ to() }} of {{ total() }}</span>
      <div class="pg__ctrl">
        <button type="button" class="pg__btn" [disabled]="page() <= 1" (click)="go(page() - 1)">Previous</button>
        @for (p of pages(); track p) {
          <button type="button" class="pg__page" [class.is-active]="p === page()"
                  [attr.aria-current]="p === page() ? 'page' : null" (click)="go(p)">{{ p }}</button>
        }
        <button type="button" class="pg__btn" [disabled]="page() >= pageCount()" (click)="go(page() + 1)">Next</button>
      </div>
    </div>
  `,
  styles: `
    .pg { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-top: 20px; }
    .pg__info { font-size: 12px; color: var(--we-muted); }
    .pg__ctrl { display: flex; align-items: center; gap: 8px; }
    .pg__btn {
      height: 44px; padding: 0 22px; border: 0; border-radius: 8px; cursor: pointer;
      background: #efeff0; color: var(--we-ink); font: 500 14px var(--font-body);
    }
    .pg__btn:disabled { color: #8a8a93; cursor: default; }
    .pg__page {
      width: 40px; height: 40px; border: 0; border-radius: 8px; cursor: pointer;
      background: transparent; font: 500 14px var(--font-body); color: var(--we-ink);
    }
    .pg__page.is-active { background: var(--we-lavender); }
    @media (max-width: 639px) { .pg__btn { height: 40px; padding: 0 16px; } }
  `,
})
export class Pagination {
  readonly page = model(1);
  readonly pageSize = input(8);
  readonly total = input(0);

  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  protected readonly from = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1));
  protected readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));
  protected readonly pages = computed(() => {
    const count = this.pageCount();
    const start = Math.max(1, Math.min(this.page() - 2, count - 4));
    const end = Math.min(count, start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  protected go(p: number): void {
    this.page.set(Math.min(Math.max(1, p), this.pageCount()));
  }
}
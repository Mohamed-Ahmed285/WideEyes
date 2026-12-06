import { signal } from '@angular/core';

const query = typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)') : null;

/** true on phone-sized screens. */
export const isMobile = signal(query?.matches ?? false);
query?.addEventListener('change', e => isMobile.set(e.matches));

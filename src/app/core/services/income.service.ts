import { Injectable, signal } from '@angular/core';
import { INCOMES_SEED } from '../data/mock-data';
import { Income } from '../models/income';

@Injectable({ providedIn: 'root' })
export class IncomeService {
  private readonly _items = signal<Income[]>(INCOMES_SEED);
  readonly items = this._items.asReadonly();

  add(income: Omit<Income, 'id'>): void {
    this._items.update(list => [...list, { ...income, id: Math.max(0, ...list.map(i => i.id)) + 1 }]);
  }

  update(id: number, changes: Partial<Omit<Income, 'id'>>): void {
    this._items.update(list => list.map(i => (i.id === id ? { ...i, ...changes } : i)));
  }

  remove(id: number): void {
    this._items.update(list => list.filter(i => i.id !== id));
  }
}

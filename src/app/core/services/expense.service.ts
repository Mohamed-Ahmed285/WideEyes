import { Injectable, signal } from '@angular/core';
import { EXPENSES_SEED } from '../data/mock-data';
import { Expense } from '../models/expense';

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  private readonly _items = signal<Expense[]>(EXPENSES_SEED);
  readonly items = this._items.asReadonly();

  add(expense: Omit<Expense, 'id'>): void {
    this._items.update(list => [...list, { ...expense, id: Math.max(0, ...list.map(e => e.id)) + 1 }]);
  }

  update(id: number, changes: Partial<Omit<Expense, 'id'>>): void {
    this._items.update(list => list.map(e => (e.id === id ? { ...e, ...changes } : e)));
  }

  remove(id: number): void {
    this._items.update(list => list.filter(e => e.id !== id));
  }
}
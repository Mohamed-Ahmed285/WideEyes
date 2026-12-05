import { Injectable, signal } from '@angular/core';
import { GOALS_SEED } from '../data/mock-data';
import { Goal } from '../models/goal';

@Injectable({ providedIn: 'root' })
export class GoalService {
  private readonly _items = signal<Goal[]>(GOALS_SEED);
  readonly items = this._items.asReadonly();

  add(goal: Omit<Goal, 'id'>): void {
    this._items.update(list => [...list, { ...goal, id: Math.max(0, ...list.map(g => g.id)) + 1 }]);
  }

  update(id: number, changes: Partial<Omit<Goal, 'id'>>): void {
    this._items.update(list => list.map(g => (g.id === id ? { ...g, ...changes } : g)));
  }

  remove(id: number): void {
    this._items.update(list => list.filter(g => g.id !== id));
  }
}
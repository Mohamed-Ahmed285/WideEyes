import { Injectable, signal } from '@angular/core';
import { GOALS_SEED } from '../data/mock-data';
import { Contribution, Goal } from '../models/goal';
import { todayIso } from '../../shared/utils/date.utils';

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

  /** Adds a contribution and keeps currentAmount in sync. */
  contribute(id: number, contribution: Omit<Contribution, 'id'>): void {
    this._items.update(list =>
      list.map(g => {
        if (g.id !== id) return g;
        const nextId = Math.max(0, ...g.contributions.map(c => c.id)) + 1;
        return {
          ...g,
          currentAmount: g.currentAmount + contribution.amount,
          contributions: [...g.contributions, { ...contribution, id: nextId }],
        };
      }),
    );
  }

  markComplete(id: number, date: string = todayIso()): void {
    this.update(id, { completedDate: date });
  }
}
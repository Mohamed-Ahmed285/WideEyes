import { Injectable } from '@angular/core';
import { runTransaction } from 'firebase/firestore';
import { todayIso } from '../../shared/utils/date.utils';
import { firestore } from '../firebase/firebase';
import { Contribution, Goal } from '../models/goal';
import { UserRecords } from './user-records';

@Injectable({ providedIn: 'root' })
export class GoalService extends UserRecords<Goal> {
  constructor() {
    super('goals');
  }

  async contribute(id: string, contribution: Omit<Contribution, 'id'>): Promise<void> {
    const reference = this.record(id);
    const entry = { ...contribution, id: crypto.randomUUID() };
    // Firestore transactions need a live connection and cannot resume after a reload.
    const warnBeforeReload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warnBeforeReload);
    try {
      await runTransaction(firestore, async (transaction) => {
        const snapshot = await transaction.get(reference);
        if (!snapshot.exists()) throw new Error('This goal no longer exists.');
        const goal = snapshot.data() as Omit<Goal, 'id'>;
        if (goal.completedDate) throw new Error('This goal is already complete.');
        const currentAmount = Math.round((goal.currentAmount + entry.amount) * 100) / 100;
        transaction.update(reference, {
          currentAmount,
          contributions: [...goal.contributions, entry],
        });
      });
    } finally {
      window.removeEventListener('beforeunload', warnBeforeReload);
    }
  }

  markComplete(id: string, date = todayIso()): Promise<void> {
    return this.update(id, { completedDate: date });
  }
}

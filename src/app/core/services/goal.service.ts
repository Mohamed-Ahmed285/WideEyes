import { computed, Injectable, linkedSignal } from '@angular/core';
import { runTransaction } from 'firebase/firestore';
import { todayIso } from '../../shared/utils/date.utils';
import { firestore } from '../firebase/firebase';
import { Contribution, Goal } from '../models/goal';
import { UserRecords } from './user-records';

@Injectable({ providedIn: 'root' })
export class GoalService extends UserRecords<Goal> {
  // Transactions commit before the query listener can deliver the updated goal.
  private readonly confirmedContributions = linkedSignal({
    source: () => ({ uid: this.userId(), goals: this.savedItems() }),
    computation: ({ uid, goals }, previous): Map<string, Contribution[]> => {
      const pending = new Map<string, Contribution[]>();
      if (!previous || previous.source.uid !== uid) return pending;
      for (const goal of goals) {
        const missing = previous.value.get(goal.id)
          ?.filter(entry => !goal.contributions.some(saved => saved.id === entry.id));
        if (missing?.length) pending.set(goal.id, missing);
      }
      return pending;
    },
  });

  override readonly items = computed(() => this.savedItems().map(goal => {
    const missing = this.confirmedContributions().get(goal.id);
    if (!missing) return goal;

    const amount = missing.reduce((total, entry) => total + entry.amount, 0);
    return {
      ...goal,
      currentAmount: Math.round((goal.currentAmount + amount) * 100) / 100,
      contributions: [...goal.contributions, ...missing],
    };
  }));

  constructor() {
    super('goals');
  }

  async contribute(id: string, contribution: Omit<Contribution, 'id'>): Promise<Goal> {
    const uid = this.userId();
    const reference = this.record(id);
    const entry = { ...contribution, id: crypto.randomUUID() };
    // Firestore transactions need a live connection and cannot resume after a reload.
    const warnBeforeReload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warnBeforeReload);
    try {
      const committed = await runTransaction(firestore, async (transaction) => {
        const snapshot = await transaction.get(reference);
        if (!snapshot.exists()) throw new Error('This goal no longer exists.');
        const goal = snapshot.data() as Omit<Goal, 'id'>;
        if (goal.completedDate) throw new Error('This goal is already complete.');
        const currentAmount = Math.round((goal.currentAmount + entry.amount) * 100) / 100;
        const contributions = [...goal.contributions, entry];
        transaction.update(reference, { currentAmount, contributions });
        return { ...goal, id, currentAmount, contributions };
      });
      const displayed = this.userId() === uid ? this.items().find(goal => goal.id === id) : undefined;
      if (displayed) {
        const missing = committed.contributions.filter(candidate =>
          !displayed.contributions.some(saved => saved.id === candidate.id),
        );
        if (missing.length) {
          this.confirmedContributions.update(pending =>
            new Map(pending).set(id, [...(pending.get(id) ?? []), ...missing]),
          );
        }
      }
      return committed;
    } finally {
      window.removeEventListener('beforeunload', warnBeforeReload);
    }
  }

  markComplete(id: string, date = todayIso()): Promise<void> {
    return this.update(id, { completedDate: date });
  }
}

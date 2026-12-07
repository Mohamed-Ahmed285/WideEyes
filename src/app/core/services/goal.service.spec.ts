import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { onSnapshot, runTransaction, Transaction } from 'firebase/firestore';
import { vi } from 'vitest';
import { Goal, goalProgress } from '../models/goal';
import { AuthService } from './auth.service';
import { GoalService } from './goal.service';

vi.mock('firebase/firestore', { spy: true });

describe('GoalService', () => {
  let service: GoalService;
  let showSnapshot: (goal: Goal) => void;

  beforeEach(() => {
    vi.mocked(onSnapshot).mockImplementation((_reference, observer) => {
      const receive = observer as unknown as (snapshot: unknown) => void;
      showSnapshot = (goal) => receive({ docs: [{ id: goal.id, data: () => goal }] });
      return () => {};
    });
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { uid: signal('test-user') } }],
    });
    service = TestBed.inject(GoalService);
    TestBed.tick();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('shows a confirmed contribution before the listener catches up without counting it twice', async () => {
    const initial: Goal = {
      id: 'goal', name: 'Course', icon: 'laptop', tone: 'blue', targetAmount: 100,
      startingAmount: 0, currentAmount: 0, dueDate: '2026-12-31', contributions: [],
    };
    const newer: Goal = {
      ...initial, currentAmount: 10,
      contributions: [{ id: 'other-device', amount: 10, date: '2026-12-01' }],
    };
    vi.mocked(runTransaction).mockImplementation(async (_firestore, run) => run({
      get: async () => ({ exists: () => true, data: () => newer }),
      update: vi.fn(),
    } as unknown as Transaction));
    showSnapshot(initial);

    const saved = await service.contribute(initial.id, { amount: 25, date: '2026-12-02' });
    expect(saved.currentAmount).toBe(35);
    expect(service.items()[0]).toEqual(saved);

    showSnapshot(newer);
    expect(service.items()[0]).toEqual(saved);

    showSnapshot(saved);
    expect(service.items()[0]).toEqual(saved);
    expect(service.items()[0].contributions).toHaveLength(2);
  });

  it('shows positive progress below one percent', () => {
    expect(goalProgress(5, 1000).label).toBe('<1%');
    expect(goalProgress(0, 1000).label).toBe('0%');
    expect(goalProgress(250, 1000).label).toBe('25%');
  });
});

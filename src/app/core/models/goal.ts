import { Tone } from '../constants/palette';

export interface Contribution {
  id: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface Goal {
  id: string;
  name: string;
  icon: string; // key of GOAL_ICONS
  tone: Tone;
  targetAmount: number;
  startingAmount: number; // saved before any tracked contribution
  currentAmount: number; // startingAmount + all contributions (kept in sync by GoalService)
  dueDate: string; // YYYY-MM-DD
  notes?: string;
  contributions: Contribution[];
  completedDate?: string; // YYYY-MM-DD, present once the goal is marked complete
}

export function goalProgress(saved: number, target: number): { percent: number; label: string } {
  const percent = target > 0 ? Math.min(100, Math.max(0, (saved / target) * 100)) : 0;
  const label = percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`;
  return { percent, label };
}

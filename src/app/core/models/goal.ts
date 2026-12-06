import { Tone } from '../constants/palette';

export interface Contribution {
  id: number;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface Goal {
  id: number;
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
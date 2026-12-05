import { Tone } from '../constants/palette';

export interface Goal {
  id: number;
  name: string;
  icon: string; // key of GOAL_ICONS
  tone: Tone;
  targetAmount: number;
  currentAmount: number;
  dueDate: string; // YYYY-MM-DD
}
import {
  LucideBriefcase, LucideCamera, LucideCar, LucideHeartPulse, LucideHouse, LucideIcon,
  LucideLandmark, LucideLaptop, LucidePenTool, LucidePlane, LucidePlay,
  LucideShieldCheck, LucideShoppingBag, LucideShoppingBasket, LucideSofa,
  LucideTrainFront, LucideUtensils, LucideWallet, LucideZap,
} from '@lucide/angular';
import { Tone } from './palette';

export interface CategoryMeta {
  name: string;
  tone: Tone;
  icon: LucideIcon;
}

export const EXPENSE_CATEGORIES: CategoryMeta[] = [
  { name: 'Housing', tone: 'purple', icon: LucideHouse },
  { name: 'Shopping', tone: 'pink', icon: LucideShoppingBag },
  { name: 'Groceries', tone: 'green', icon: LucideShoppingBasket },
  { name: 'Health', tone: 'peach', icon: LucideHeartPulse },
  { name: 'Food & dining', tone: 'peach', icon: LucideUtensils },
  { name: 'Utilities', tone: 'yellow', icon: LucideZap },
  { name: 'Transport', tone: 'blue', icon: LucideTrainFront },
  { name: 'Subscriptions', tone: 'purple', icon: LucidePlay },
];

export const INCOME_CATEGORIES: CategoryMeta[] = [
  { name: 'Salary', tone: 'green', icon: LucideBriefcase },
  { name: 'Freelance', tone: 'purple', icon: LucidePenTool },
  { name: 'Interest', tone: 'green', icon: LucideLandmark },
  { name: 'Other', tone: 'yellow', icon: LucideCamera },
];

const FALLBACK: CategoryMeta = { name: 'Other', tone: 'yellow', icon: LucideWallet };

export function findCategory(name: string): CategoryMeta {
  return [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find(c => c.name === name) ?? FALLBACK;
}

export const GOAL_ICONS: Record<string, LucideIcon> = {
  laptop: LucideLaptop,
  plane: LucidePlane,
  shield: LucideShieldCheck,
  car: LucideCar,
  sofa: LucideSofa,
  house: LucideHouse,
};

export interface GoalChoice {
  icon: string; // key of GOAL_ICONS
  tone: Tone;
  label: string;
}

/** The icon & color chips in the Create / Edit Goal dialog. */
export const GOAL_CHOICES: GoalChoice[] = [
  { icon: 'laptop', tone: 'purple', label: 'Laptop' },
  { icon: 'plane', tone: 'blue', label: 'Travel' },
  { icon: 'shield', tone: 'green', label: 'Safety net' },
  { icon: 'car', tone: 'peach', label: 'Car' },
  { icon: 'house', tone: 'yellow', label: 'Home' },
];

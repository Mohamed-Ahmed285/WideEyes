export interface CategoryLimit {
  category: string;
  limit: number;
}

/** وثيقة واحدة لكل شهر في Firestore: users/{uid}/budgets/{id} */
export interface Budget {
  id: string;
  month: string; // YYYY-MM
  total: number;
  limits: CategoryLimit[];
}

export type BudgetState = 'ok' | 'warn' | 'over';

export interface BudgetLine {
  category: string;
  limit: number;
  spent: number;
  remaining: number;
  percent: number;
  state: BudgetState;
}

export interface BudgetSummary {
  id: string;
  month: string;
  total: number;
  spent: number;
  remaining: number;
  percent: number;
  state: BudgetState;
  lines: BudgetLine[];
  unbudgeted: number;
}

export function budgetState(percent: number): BudgetState {
  return percent >= 100 ? 'over' : percent >= 80 ? 'warn' : 'ok';
}

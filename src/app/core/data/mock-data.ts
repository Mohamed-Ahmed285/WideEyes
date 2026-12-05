import { Expense } from '../models/expense';
import { Goal } from '../models/goal';
import { Income } from '../models/income';

const pad = (n: number) => String(n).padStart(2, '0');

// ---- June 2026: matches the design exactly ----
const JUNE_EXPENSES: Expense[] = [
  { id: 1, title: 'Monthly rent', category: 'Housing', amount: 1400, date: '2026-06-01', paymentMethod: 'Bank transfer', recurring: true },
  { id: 2, title: 'Whole Foods Market', category: 'Groceries', amount: 320, date: '2026-06-04', paymentMethod: 'Debit card', recurring: false },
  { id: 3, title: 'Sunday brunch', category: 'Food & dining', amount: 180, date: '2026-06-08', paymentMethod: 'Credit card', recurring: false },
  { id: 4, title: 'Metro & rides', category: 'Transport', amount: 120, date: '2026-06-10', paymentMethod: 'Debit card', recurring: false },
  { id: 5, title: 'Electricity & internet', category: 'Utilities', amount: 160, date: '2026-06-12', paymentMethod: 'Bank transfer', recurring: true },
  { id: 6, title: 'Weekend essentials', category: 'Shopping', amount: 360, date: '2026-06-15', paymentMethod: 'Credit card', recurring: false },
  { id: 7, title: 'Dental checkup', category: 'Health', amount: 200, date: '2026-06-20', paymentMethod: 'Debit card', recurring: false },
  { id: 8, title: 'Digital subscriptions', category: 'Subscriptions', amount: 100, date: '2026-06-24', paymentMethod: 'Credit card', recurring: true },
];

const JUNE_INCOMES: Income[] = [
  { id: 1, source: 'Studio North', category: 'Salary', amount: 5200, date: '2026-06-01', paymentMethod: 'Bank transfer', recurring: true },
  { id: 2, source: 'Brand design project', category: 'Freelance', amount: 1200, date: '2026-06-12', paymentMethod: 'Bank transfer', recurring: false },
  { id: 3, source: 'Savings interest', category: 'Interest', amount: 80, date: '2026-06-25', paymentMethod: 'Bank transfer', recurring: false },
  { id: 4, source: 'Camera resale', category: 'Other', amount: 320, date: '2026-06-28', paymentMethod: 'Bank transfer', recurring: false },
];

// ---- Jan–May: generated so the chart totals match the design ----
const EXPENSE_TOTALS = [3250, 2950, 3380, 3100, 3200];
const INCOME_TOTALS = [5300, 5600, 5800, 6100, 6400];

function buildHistory() {
  const expenses: Expense[] = [];
  const incomes: Income[] = [];

  EXPENSE_TOTALS.forEach((total, i) => {
    const m = pad(i + 1);
    expenses.push(
      { id: 100 + i * 2, title: 'Monthly rent', category: 'Housing', amount: 1400, date: `2026-${m}-01`, paymentMethod: 'Bank transfer', recurring: true },
      { id: 101 + i * 2, title: 'Everyday spending', category: 'Groceries', amount: total - 1400, date: `2026-${m}-15`, paymentMethod: 'Debit card', recurring: false },
    );
  });

 INCOME_TOTALS.forEach((total, i) => {
  const m = pad(i + 1);
  incomes.push(
    { id: 100 + i * 2, source: 'Studio North', category: 'Salary', amount: 5200, date: `2026-${m}-01`, paymentMethod: 'Bank transfer', recurring: true },
    { id: 101 + i * 2, source: 'Side income', category: 'Freelance', amount: total - 5200, date: `2026-${m}-15`, paymentMethod: 'Bank transfer', recurring: false },
  );
});

  return { expenses, incomes };
}

const history = buildHistory();

export const EXPENSES_SEED: Expense[] = [...history.expenses, ...JUNE_EXPENSES];
export const INCOMES_SEED: Income[] = [...history.incomes, ...JUNE_INCOMES];

export const GOALS_SEED: Goal[] = [
  { id: 1, name: 'New Laptop', icon: 'laptop', tone: 'purple', targetAmount: 2400, currentAmount: 1800, dueDate: '2026-09-30' },
  { id: 2, name: 'Vacation', icon: 'plane', tone: 'blue', targetAmount: 3000, currentAmount: 1200, dueDate: '2026-12-15' },
];

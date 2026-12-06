import { Expense } from '../models/expense';
import { Goal } from '../models/goal';
import { Income } from '../models/income';

const pad = (n: number) => String(n).padStart(2, '0');

// ---- June 2026: matches the design exactly ----
const JUNE_EXPENSES: Expense[] = [
  { id: 1, title: 'Monthly rent', category: 'Housing', amount: 1400, date: '2026-06-01', paymentMethod: 'Bank transfer', recurring: true, notes: 'Weekly grocery shop.' },
  { id: 2, title: 'Whole Foods Market', category: 'Groceries', amount: 320, date: '2026-06-04', paymentMethod: 'Debit card', recurring: false },
  { id: 3, title: 'Sunday brunch', category: 'Food & dining', amount: 180, date: '2026-06-08', paymentMethod: 'Credit card', recurring: false },
  { id: 4, title: 'Metro & rides', category: 'Transport', amount: 120, date: '2026-06-10', paymentMethod: 'Debit card', recurring: false },
  { id: 5, title: 'Electricity & internet', category: 'Utilities', amount: 160, date: '2026-06-12', paymentMethod: 'Bank transfer', recurring: true },
  { id: 6, title: 'Weekend essentials', category: 'Shopping', amount: 360, date: '2026-06-15', paymentMethod: 'Credit card', recurring: false },
  { id: 7, title: 'Dental checkup', category: 'Health', amount: 200, date: '2026-06-20', paymentMethod: 'Debit card', recurring: false },
  { id: 8, title: 'Digital subscriptions', category: 'Subscriptions', amount: 100, date: '2026-06-24', paymentMethod: 'Credit card', recurring: true },
];

const JUNE_INCOMES: Income[] = [
  { id: 1, source: 'Studio North', category: 'Salary', amount: 5200, date: '2026-06-01', paymentMethod: 'Bank transfer', recurring: true, notes: 'June salary' },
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
  {
    id: 1, name: 'New Laptop', icon: 'laptop', tone: 'purple',
    targetAmount: 2400, startingAmount: 1400, currentAmount: 1800, dueDate: '2026-09-30',
    notes: 'A laptop for work and everything after.',
    contributions: [{ id: 1, amount: 400, date: '2026-06-20', note: 'Freelance savings' }],
  },
  {
    id: 2, name: 'Vacation', icon: 'plane', tone: 'blue',
    targetAmount: 3000, startingAmount: 900, currentAmount: 1200, dueDate: '2026-12-15',
    contributions: [{ id: 1, amount: 300, date: '2026-06-15' }],
  },
  {
    id: 3, name: 'Emergency Fund', icon: 'shield', tone: 'green',
    targetAmount: 10000, startingAmount: 4340, currentAmount: 5000, dueDate: '2027-06-30',
    contributions: [{ id: 1, amount: 660, date: '2026-06-10' }],
  },
  {
    id: 4, name: 'New Car', icon: 'car', tone: 'peach',
    targetAmount: 18000, startingAmount: 900, currentAmount: 1000, dueDate: '2028-12-31',
    contributions: [{ id: 1, amount: 100, date: '2026-06-05' }],
  },
  {
    id: 5, name: 'Home office', icon: 'sofa', tone: 'green',
    targetAmount: 600, startingAmount: 0, currentAmount: 600, dueDate: '2026-05-31',
    notes: 'A little more comfort for your everyday.',
    contributions: [
      { id: 1, amount: 450, date: '2026-03-10', note: 'Jan–May contributions' },
      { id: 2, amount: 150, date: '2026-05-28' },
    ],
    completedDate: '2026-05-28',
  },
];

export interface ActivityItem {
  id: string;
  title: string;
  category: string;
  date: string;
  amount: number; // negative for expenses
  type: 'income' | 'expense';
}
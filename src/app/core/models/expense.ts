export type PaymentMethod = 'Credit card' | 'Debit card' | 'Bank transfer' | 'Cash';
export const PAYMENT_METHODS: PaymentMethod[] = ['Credit card', 'Debit card', 'Bank transfer', 'Cash'];

export interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  recurring: boolean;
  notes?: string;
}

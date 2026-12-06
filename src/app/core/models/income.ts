import { PaymentMethod } from './expense';

export interface Income {
  id: number;
  source: string;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  recurring: boolean;
  notes?: string;
}

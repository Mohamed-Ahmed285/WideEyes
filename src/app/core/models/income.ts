export interface Income {
  id: number;
  source: string;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  recurring: boolean;
}
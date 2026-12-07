import { Injectable } from '@angular/core';
import { Expense } from '../models/expense';
import { UserRecords } from './user-records';

@Injectable({ providedIn: 'root' })
export class ExpenseService extends UserRecords<Expense> {
  constructor() {
    super('expenses');
  }
}

import { Injectable } from '@angular/core';
import { Income } from '../models/income';
import { UserRecords } from './user-records';

@Injectable({ providedIn: 'root' })
export class IncomeService extends UserRecords<Income> {
  constructor() {
    super('income');
  }
}

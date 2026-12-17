import { Injectable, signal } from '@angular/core';

export type TxKind = 'expense' | 'income';

export type DialogType =
  | 'transaction-chooser'
  | 'expense-form'
  | 'income-form'
  | 'expense-details'
  | 'income-details'
  | 'expense-delete'
  | 'income-delete'
  | 'goal-form'
  | 'goal-details'
  | 'goal-contribution'
  | 'goal-delete'
  | 'budget-form'
  | 'budget-delete';

export interface DialogState {
  type: DialogType;
  id?: string; // present when editing, viewing or deleting an existing item
}

@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly _state = signal<DialogState | null>(null);
  readonly state = this._state.asReadonly();

  open(type: DialogType, id?: string): void {
    this._state.set({ type, id });
  }

  close(): void {
    this._state.set(null);
  }
}

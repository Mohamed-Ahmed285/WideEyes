import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** At least 8 characters, one number and one symbol (matches the hint in the design). */
export function strongPassword(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: string = control.value ?? '';
    if (!value) return null; // `required` handles the empty case
    const ok = value.length >= 8 && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
    return ok ? null : { strongPassword: true };
  };
}

/** Group-level validator: two fields must have the same value. */
export function matchFields(field: string, confirmField: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(field);
    const b = group.get(confirmField);
    if (!a || !b) return null;
    return a.value === b.value ? null : { mismatch: true };
  };
}

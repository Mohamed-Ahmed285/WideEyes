import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Checkbox } from 'primeng/checkbox';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { AuthService } from '../../../core/services/auth.service';
import { EMAIL_PATTERN, matchFields, strongPassword } from '../../../shared/validators/auth.validators';
import { LucideEye, LucideEyeOff, LucideSparkles } from '@lucide/angular';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, Button, Checkbox, InputText, Password,LucideSparkles, LucideEye, LucideEyeOff],
  templateUrl: './register.html',
})
export class Register {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private messages = inject(MessageService);

  loading = signal(false);

  form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.pattern(EMAIL_PATTERN)]],
      password: ['', [Validators.required, strongPassword()]],
      confirmPassword: ['', [Validators.required]],
      agree: [false, [Validators.requiredTrue]],
    },
    { validators: matchFields('password', 'confirmPassword') },
  );

  get f() {
    return this.form.controls;
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { fullName, email, password } = this.form.getRawValue();
    this.loading.set(true);

    this.auth.register({ name: fullName, email, password }).subscribe({
      next: () => {
        this.loading.set(false);
        this.messages.add({
          severity: 'success',
          summary: 'Account created',
          detail: 'You can log in now.',
        });
        this.router.navigateByUrl('/auth/login');
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.messages.add({ severity: 'error', summary: 'Registration failed', detail: err.message });
      },
    });
  }
}

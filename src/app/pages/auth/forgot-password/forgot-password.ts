import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { AuthService } from '../../../core/services/auth.service';
import { EMAIL_PATTERN } from '../../../shared/validators/auth.validators';
import { LucideArrowLeft, LucideKeyRound } from '@lucide/angular';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, Button, InputText,LucideArrowLeft, LucideKeyRound],
  templateUrl: './forgot-password.html',
})
export class ForgotPassword {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private messages = inject(MessageService);

  loading = signal(false);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.pattern(EMAIL_PATTERN)]],
  });

  get f() {
    return this.form.controls;
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.auth.forgotPassword(this.f.email.value).subscribe(() => {
      this.loading.set(false);
      this.messages.add({
        severity: 'success',
        summary: 'Check your inbox',
        detail: "If an account exists for that email, we've sent a reset link.",
      });
      this.form.reset();
    });
  }
}

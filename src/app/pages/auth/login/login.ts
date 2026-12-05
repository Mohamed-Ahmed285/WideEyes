import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LucideEye, LucideEyeOff, LucideHand } from '@lucide/angular';
import { Button } from 'primeng/button';
import { Checkbox } from 'primeng/checkbox';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { AuthService } from '../../../core/services/auth.service';
import { EMAIL_PATTERN } from '../../../shared/validators/auth.validators';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, Button, Checkbox, InputText, Password, LucideHand, LucideEye, LucideEyeOff
  ],
  templateUrl: './login.html',
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private messages = inject(MessageService);

  loading = signal(false);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.pattern(EMAIL_PATTERN)]],
    password: ['', [Validators.required]],
    remember: [true],
  });

  get f() {
    return this.form.controls;
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, password, remember } = this.form.getRawValue();
    this.loading.set(true);

    this.auth.login(email, password, remember).subscribe({
      next: user => {
        this.loading.set(false);
        this.messages.add({ severity: 'success', summary: `Welcome back, ${user.name.split(' ')[0]}!` });
        this.router.navigateByUrl('/dashboard');
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.messages.add({ severity: 'error', summary: 'Login failed', detail: err.message });
      },
    });
  }
}

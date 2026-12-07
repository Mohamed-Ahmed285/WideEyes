import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Checkbox } from 'primeng/checkbox';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { Select } from 'primeng/select';
import { LucideCamera, LucideEye, LucideEyeOff, LucidePencil } from '@lucide/angular';
import { AuthService } from '../../core/services/auth.service';
import { SettingsService } from '../../core/services/settings.service';
import {
  CURRENCY_OPTIONS, DATE_FORMAT_OPTIONS, LANGUAGE_OPTIONS, NUMBER_FORMAT_OPTIONS,
} from '../../core/state/display-settings';
import { formatMonth } from '../../shared/utils/date.utils';
import { EMAIL_PATTERN, matchFields, strongPassword } from '../../shared/validators/auth.validators';

const PHONE_PATTERN = /^[+()\d\s-]{7,20}$/;

const SECTIONS = [
  { id: 'personal', label: 'Personal information' },
  { id: 'preferences', label: 'Preferences' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'security', label: 'Security' },
  { id: 'account', label: 'Account' },
];

@Component({
  selector: 'app-settings-page',
  imports: [
    ReactiveFormsModule, Checkbox, InputText, Password, Select,
    LucideCamera, LucideEye, LucideEyeOff, LucidePencil,
  ],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.css',
  host: { '(window:scroll)': 'onScroll()' },
})
export class SettingsPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly settingsService = inject(SettingsService);
  private readonly router = inject(Router);
  private readonly messages = inject(MessageService);

  protected readonly sections = SECTIONS;
  protected readonly currencyOptions = CURRENCY_OPTIONS;
  protected readonly dateFormatOptions = DATE_FORMAT_OPTIONS;
  protected readonly languageOptions = LANGUAGE_OPTIONS;
  protected readonly numberFormatOptions = NUMBER_FORMAT_OPTIONS;

  protected readonly user = this.auth.currentUser;
  protected readonly active = signal(SECTIONS[0].id);

  protected readonly initials = computed(() =>
    (this.user()?.name ?? '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join(''),
  );

  protected readonly memberSince = computed(() => {
    const created = this.user()?.createdAt;
    return created ? `Member since ${formatMonth(created.slice(0, 7))}` : '';
  });

  // ---------- Tabs (scroll to a section, and follow the scroll) ----------
  protected goTo(id: string): void {
    this.active.set(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  onScroll(): void {
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom) {
      this.active.set(SECTIONS[SECTIONS.length - 1].id);
      return;
    }
    let current = SECTIONS[0].id;
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el && el.getBoundingClientRect().top <= 140) current = s.id;
    }
    this.active.set(current);
  }

  // ---------- Personal information ----------
  protected readonly editing = signal(false);
  protected readonly savingProfile = signal(false);

  protected readonly profileForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.pattern(EMAIL_PATTERN)]],
    phone: ['', [Validators.pattern(PHONE_PATTERN)]],
    location: ['', [Validators.maxLength(80)]],
    emailPassword: [''],
  });

  protected get p() {
    return this.profileForm.controls;
  }

  constructor() {
    effect(() => {
      const user = this.user();
      if (!this.editing()) this.resetProfile(user);
    });
    effect(() => {
      const settings = this.settingsService.settings();
      if (this.prefsForm.pristine) this.prefsForm.patchValue(settings);
      if (this.appearanceForm.pristine) this.appearanceForm.patchValue(settings);
    });
  }

  private resetProfile(u = this.user()): void {
    this.profileForm.reset({
      fullName: u?.name ?? '',
      email: u?.email ?? '',
      phone: u?.phone ?? '',
      location: u?.location ?? '',
      emailPassword: '',
    });
    this.profileForm.disable();
  }

  protected startEdit(): void {
    this.editing.set(true);
    this.profileForm.enable();
  }

  protected cancelEdit(): void {
    this.editing.set(false);
    this.resetProfile();
  }

  protected saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    const v = this.profileForm.getRawValue();
    this.savingProfile.set(true);

    this.auth
      .updateProfile({ name: v.fullName, email: v.email, phone: v.phone, location: v.location }, v.emailPassword)
      .subscribe({
        next: (emailChanged) => {
          this.savingProfile.set(false);
          this.editing.set(false);
          this.resetProfile();
          this.messages.add({ severity: 'success', summary: 'Profile updated', detail: emailChanged ? 'Check your new email address to confirm the change.' : 'Your details are saved.' });
        },
        error: (err: Error) => {
          this.savingProfile.set(false);
          this.messages.add({ severity: 'error', summary: 'Could not update profile', detail: err.message });
        },
      });
  }

  // ---------- Preferences ----------
  protected readonly prefsForm = this.fb.nonNullable.group({
    currency: this.settingsService.settings().currency,
    dateFormat: this.settingsService.settings().dateFormat,
    language: this.settingsService.settings().language,
    numberFormat: this.settingsService.settings().numberFormat,
  });

  protected readonly savingPreferences = signal(false);

  protected async savePreferences(): Promise<void> {
    if (this.savingPreferences()) return;
    this.savingPreferences.set(true);
    try {
      await this.settingsService.savePreferences(this.prefsForm.getRawValue());
      this.prefsForm.markAsPristine();
      this.messages.add({ severity: 'success', summary: 'Preferences saved' });
    } catch {
      this.messages.add({ severity: 'error', summary: 'Could not save preferences' });
    } finally {
      this.savingPreferences.set(false);
    }
  }

  // ---------- Appearance ----------
  protected readonly appearanceForm = this.fb.nonNullable.group({
    showCategoryColors: this.settingsService.settings().showCategoryColors,
    compactRows: this.settingsService.settings().compactRows,
    showCents: this.settingsService.settings().showCents,
  });

  protected readonly savingAppearance = signal(false);

  protected async saveAppearance(): Promise<void> {
    if (this.savingAppearance()) return;
    this.savingAppearance.set(true);
    try {
      await this.settingsService.saveAppearance(this.appearanceForm.getRawValue());
      this.appearanceForm.markAsPristine();
      this.messages.add({ severity: 'success', summary: 'Appearance saved' });
    } catch {
      this.messages.add({ severity: 'error', summary: 'Could not save appearance' });
    } finally {
      this.savingAppearance.set(false);
    }
  }

  // ---------- Security ----------
  protected readonly savingPassword = signal(false);

  protected readonly passwordForm = this.fb.nonNullable.group(
    {
      current: ['', [Validators.required]],
      next: ['', [Validators.required, strongPassword()]],
      confirm: ['', [Validators.required]],
    },
    { validators: matchFields('next', 'confirm') },
  );

  protected get pw() {
    return this.passwordForm.controls;
  }

  protected updatePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { current, next } = this.passwordForm.getRawValue();
    this.savingPassword.set(true);

    this.auth.changePassword(current, next).subscribe({
      next: () => {
        this.savingPassword.set(false);
        this.passwordForm.reset();
        this.messages.add({ severity: 'success', summary: 'Password updated', detail: 'Use it next time you log in.' });
      },
      error: (err: Error) => {
        this.savingPassword.set(false);
        this.pw.current.setErrors({ incorrect: true });
        this.pw.current.markAsTouched();
        this.messages.add({ severity: 'error', summary: 'Could not update password', detail: err.message });
      },
    });
  }

  // ---------- Account ----------
  protected readonly confirmingDelete = signal(false);
  protected readonly deleting = signal(false);
  protected readonly deletionPending = this.auth.deletingAccount;
  protected readonly deleteForm = this.fb.nonNullable.group({
    password: ['', Validators.required],
  });

  protected async logout(): Promise<void> {
    try {
      await this.auth.logout();
      await this.router.navigateByUrl('/auth/login');
    } catch {
      this.messages.add({ severity: 'error', summary: 'Could not log out' });
    }
  }

  protected cancelDelete(): void {
    this.deleteForm.reset();
    this.confirmingDelete.set(false);
  }

  protected deleteAccount(): void {
    if (this.deleteForm.invalid || this.deleting()) return;
    this.deleting.set(true);
    this.auth.deleteAccount(this.deleteForm.getRawValue().password).subscribe({
      next: () => {
        this.deleteForm.reset();
        this.messages.add({ severity: 'success', summary: 'Account deleted' });
        void this.router.navigateByUrl('/auth/login');
      },
      error: (error: Error) => {
        this.deleting.set(false);
        this.deleteForm.reset();
        this.messages.add({ severity: 'error', summary: 'Could not delete account', detail: error.message });
      },
    });
  }
}

import { Component, computed, inject, signal } from '@angular/core';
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
  });

  protected get p() {
    return this.profileForm.controls;
  }

  constructor() {
    this.resetProfile();
  }

  private resetProfile(): void {
    const u = this.user();
    this.profileForm.reset({
      fullName: u?.name ?? '',
      email: u?.email ?? '',
      phone: u?.phone ?? '',
      location: u?.location ?? '',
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
      .updateProfile({ name: v.fullName, email: v.email, phone: v.phone, location: v.location })
      .subscribe({
        next: () => {
          this.savingProfile.set(false);
          this.editing.set(false);
          this.resetProfile();
          this.messages.add({ severity: 'success', summary: 'Profile updated', detail: 'Your details are saved.' });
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

  protected savePreferences(): void {
    this.settingsService.savePreferences(this.prefsForm.getRawValue());
    this.messages.add({
      severity: 'success',
      summary: 'Preferences saved',
      detail: 'Your numbers and dates now look the way you like.',
    });
  }

  // ---------- Appearance ----------
  protected readonly appearanceForm = this.fb.nonNullable.group({
    showCategoryColors: this.settingsService.settings().showCategoryColors,
    compactRows: this.settingsService.settings().compactRows,
    showCents: this.settingsService.settings().showCents,
  });

  protected saveAppearance(): void {
    this.settingsService.saveAppearance(this.appearanceForm.getRawValue());
    this.messages.add({ severity: 'success', summary: 'Appearance saved', detail: 'Your changes are applied.' });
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
  protected logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/auth/login');
  }

  protected requestDelete(): void {
    // Opens the "Delete your account?" confirmation dialog (Prototype step),
    // which then calls auth.deleteAccount().
  }
}

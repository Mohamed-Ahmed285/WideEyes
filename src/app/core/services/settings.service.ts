import { Injectable, effect, inject } from '@angular/core';
import { DEFAULT_SETTINGS, DisplaySettings, displaySettings } from '../state/display-settings';
import { AuthService } from './auth.service';

type Preferences = Pick<DisplaySettings, 'currency' | 'dateFormat' | 'language' | 'numberFormat'>;
type Appearance = Pick<DisplaySettings, 'showCategoryColors' | 'compactRows' | 'showCents'>;

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly auth = inject(AuthService);
  readonly settings = displaySettings.asReadonly();

  constructor() {
    effect(() => {
      const settings = { ...DEFAULT_SETTINGS, ...this.auth.displayPreferences() };
      displaySettings.set(settings);
      document.body.classList.toggle('compact-rows', settings.compactRows);
      document.body.classList.toggle('no-category-colors', !settings.showCategoryColors);
    });
  }

  savePreferences(preferences: Preferences): Promise<void> {
    return this.auth.savePreferences(preferences);
  }

  saveAppearance(appearance: Appearance): Promise<void> {
    return this.auth.savePreferences(appearance);
  }
}

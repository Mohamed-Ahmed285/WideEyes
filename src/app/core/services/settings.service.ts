import { Injectable } from '@angular/core';
import { DisplaySettings, displaySettings, persistSettings } from '../state/display-settings';

type Preferences = Pick<DisplaySettings, 'currency' | 'dateFormat' | 'language' | 'numberFormat'>;
type Appearance = Pick<DisplaySettings, 'showCategoryColors' | 'compactRows' | 'showCents'>;

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly settings = displaySettings.asReadonly();

  constructor() {
    this.applyBodyClasses(displaySettings());
  }

  savePreferences(preferences: Preferences): void {
    this.save({ ...displaySettings(), ...preferences });
  }

  saveAppearance(appearance: Appearance): void {
    this.save({ ...displaySettings(), ...appearance });
  }

  private save(next: DisplaySettings): void {
    persistSettings(next);
    this.applyBodyClasses(next);
  }

  /** Compact rows and category colours are plain CSS switches on <body> (see styles.css). */
  private applyBodyClasses(s: DisplaySettings): void {
    document.body.classList.toggle('compact-rows', s.compactRows);
    document.body.classList.toggle('no-category-colors', !s.showCategoryColors);
  }
}

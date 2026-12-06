import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { SettingsService } from './core/services/settings.service';import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { providePrimeNG } from 'primeng/config';
import { MessageService } from 'primeng/api';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import { routes } from './app.routes';


const WideEyesPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{zinc.50}', 100: '{zinc.100}', 200: '{zinc.200}', 300: '{zinc.300}',
      400: '{zinc.400}', 500: '{zinc.500}', 600: '{zinc.600}', 700: '{zinc.700}',
      800: '{zinc.800}', 900: '{zinc.900}', 950: '{zinc.950}',
    },
    colorScheme: {
      light: {
        primary: {
          color: '#111111',
          contrastColor: '#ffffff',
          hoverColor: '#2b2b2b',
          activeColor: '#3a3a3a',
        },
      },
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(),
     provideAppInitializer(() => {
      inject(SettingsService); // applies saved display settings (compact rows, colours) at startup
    }),
    MessageService,
    providePrimeNG({
      theme: { preset: WideEyesPreset, options: { darkModeSelector: false } },
    }),
  ],
};

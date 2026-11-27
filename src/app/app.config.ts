import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { DateAdapter, MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';

import { routes } from './app.routes';
import { FrDateAdapter } from './shared/fr-date-adapter';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes),
    provideNativeDateAdapter(),
    { provide: DateAdapter, useClass: FrDateAdapter },
    { provide: MAT_DATE_LOCALE, useValue: 'fr-FR' }
  ]
};

import { ConfirmDialogService } from '../../../shared/confirm-dialog/confirm-dialog';
import { NotificationService } from '../../../services/notification.service';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import type { AdministratorResponseDto } from '@fpm/contracts';
import { provideHttpClient } from '@angular/common/http';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

/** Outils communs aux specs des pages admin des administrateurs. */
export const ADMIN_ADMINISTRATORS_URL = `${environment.apiUrl}/admin/administrators`;
export const ALEX_MARTIN: AdministratorResponseDto = {
  id: '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a',
  email: 'alex.martin@example.fr',
  firstName: 'Alex',
  lastName: 'Martin',
  role: 'ADMIN',
  isActive: true
};
export const SAM_LE_BRIS: AdministratorResponseDto = {
  ...ALEX_MARTIN,
  id: '2c4e6a8b-1d3f-4a5b-8c7d-9e0f1a2b3c4d',
  email: 'sam.lebris@example.fr',
  firstName: 'Sam',
  lastName: 'Le Bris',
  isActive: false
};

// Fichier compilé avec l'app (il n'est pas en .spec.ts) : pas de `vi` ici, les specs passent leurs mocks.
export const administratorPageProviders = (
  confirmDialog: Pick<ConfirmDialogService, 'confirm'>,
  notifications: Pick<NotificationService, 'showSuccess' | 'showError'>
) => [
  provideHttpClient(),
  provideHttpClientTesting(),
  { provide: ConfirmDialogService, useValue: confirmDialog },
  { provide: NotificationService, useValue: notifications }
];

export const settle = () => TestBed.inject(ApplicationRef).whenStable();

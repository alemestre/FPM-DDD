import { ConfirmDialogService } from '../../../shared/confirm-dialog/confirm-dialog';
import { NotificationService } from '../../../services/notification.service';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import type { AdminCustomerResponseDto } from '@fpm/contracts';
import { provideHttpClient } from '@angular/common/http';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

/** Outils communs aux specs des pages admin des clients. */
export const ADMIN_CUSTOMERS_URL = `${environment.apiUrl}/admin/customers`;
export const MARIE_DURAND: AdminCustomerResponseDto = {
    id: '3f0c9a52-8a6e-4c1b-9d57-2b1e7f4a6c10',
    email: 'marie.durand@example.fr',
    firstName: 'Marie',
    lastName: 'Durand',
    phone: '06 12 34 56 78',
    address: { line1: '1 rue des Lilas', line2: '', postalCode: '29000', city: 'Quimper' },
    emailVerified: true
};

// Fichier compilé avec l'app (il n'est pas en .spec.ts) : pas de `vi` ici, les specs passent leurs mocks.
export const customerPageProviders = (
    confirmDialog: Pick<ConfirmDialogService, 'confirm'>,
    notifications: Pick<NotificationService, 'showSuccess' | 'showError'>
) => [
    provideHttpClient(),
    provideHttpClientTesting(),
    { provide: ConfirmDialogService, useValue: confirmDialog },
    { provide: NotificationService, useValue: notifications }
];

export const settle = () => TestBed.inject(ApplicationRef).whenStable();

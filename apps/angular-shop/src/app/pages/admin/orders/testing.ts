import { ConfirmDialogService } from '../../../shared/confirm-dialog/confirm-dialog';
import { NotificationService } from '../../../services/notification.service';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import type { OrderResponseDto } from '@fpm/contracts';
import { provideHttpClient } from '@angular/common/http';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

/** Outils communs aux specs des pages admin des commandes. */
export const ADMIN_ORDERS_URL = `${environment.apiUrl}/admin/orders`;
export const ORDER_2026_11_7: OrderResponseDto = {
    id: '6d4e2f1a-8b3c-4d5e-9f60-7a1b2c3d4e5f',
    number: '2026-11-7',
    status: 'PENDING',
    isModified: false,
    createdAt: '2026-11-16T11:00:00.000Z',
    estimatedPickupDate: '2026-11-18',
    contact: {
        firstName: 'Marie',
        lastName: 'Durand',
        email: 'marie.durand@example.fr',
        phone: '06 12 34 56 78'
    },
    billingAddress: { line1: '1 rue des Lilas', line2: '', postalCode: '29000', city: 'Quimper' },
    items: [
        {
            productId: 'e3bb189e-8bf9-4888-9912-ace4e6543002',
            productName: 'Pommes',
            unitPrice: 2.5,
            vatRate: 5.5,
            quantity: 4,
            confirmedQuantity: 4,
            total: 10.55
        }
    ],
    subtotal: 10,
    tax: 0.55,
    total: 10.55
};

// Fichier compilé avec l'app (il n'est pas en .spec.ts) : pas de `vi` ici, les specs passent leurs mocks.
export const orderPageProviders = (
    confirmDialog: Pick<ConfirmDialogService, 'confirm'>,
    notifications: Pick<NotificationService, 'showSuccess' | 'showError'>
) => [
    provideHttpClient(),
    provideHttpClientTesting(),
    { provide: ConfirmDialogService, useValue: confirmDialog },
    { provide: NotificationService, useValue: notifications }
];

export const settle = () => TestBed.inject(ApplicationRef).whenStable();

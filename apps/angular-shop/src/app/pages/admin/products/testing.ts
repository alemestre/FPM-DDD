import { ConfirmDialogService } from '../../../shared/confirm-dialog/confirm-dialog';
import { NotificationService } from '../../../services/notification.service';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import type {
    CategoryResponseDto,
    ProducerResponseDto,
    ProductWithProducerResponseDto,
} from '@fpm/contracts';
import { provideHttpClient } from '@angular/common/http';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

/** Outils communs aux specs des pages admin des produits. */
export const ADMIN_PRODUCTS_URL = `${environment.apiUrl}/admin/products`;
export const ADMIN_PRODUCERS_URL = `${environment.apiUrl}/admin/producers`;
export const CATEGORIES_URL = `${environment.apiUrl}/categories`;

export const FRUITS: CategoryResponseDto = {
    id: 'b3bb189e-8bf9-4888-9912-ace4e6543002',
    name: 'Fruits',
    slug: 'fruits',
};
export const BOISSONS: CategoryResponseDto = {
    id: 'c3bb189e-8bf9-4888-9912-ace4e6543002',
    name: 'Boissons',
    slug: 'boissons',
};

export const FERME_DU_BOIS: ProducerResponseDto = {
    id: 'c4f2a8d1-3b6e-4f7a-9d2c-1e5b8a7f6c30',
    name: 'Ferme du Bois',
    email: 'contact@fermedubois.fr',
    phone: '06 12 34 56 78',
    vatNumber: 'FR40303265045',
    addressLine1: '12 chemin des Prés',
    addressLine2: '',
    postalCode: '29200',
    city: 'Brest',
    isActive: true,
};
export const VERGER_FERME: ProducerResponseDto = {
    ...FERME_DU_BOIS,
    id: 'd4f2a8d1-3b6e-4f7a-9d2c-1e5b8a7f6c30',
    name: 'Verger fermé',
    isActive: false,
};

export const POMMES: ProductWithProducerResponseDto = {
    id: 'e3bb189e-8bf9-4888-9912-ace4e6543002',
    name: 'Pommes Golden',
    price: 3.5,
    vatRate: 5.5,
    stock: 20,
    minStock: 5,
    producer: { id: FERME_DU_BOIS.id, name: FERME_DU_BOIS.name },
    categoryId: FRUITS.id,
    image: 'https://example.com/images/pommes.jpg',
    unit: 'KG',
    content: null,
    referencePrice: { amount: 3.5, unit: 'kg' },
    isAvailable: true,
};

// Fichier compilé avec l'app (il n'est pas en .spec.ts) : pas de `vi` ici, les specs passent leurs mocks.
export const productPageProviders = (
    confirmDialog: Pick<ConfirmDialogService, 'confirm'>,
    notifications: Pick<NotificationService, 'showSuccess' | 'showError'>,
) => [
    provideHttpClient(),
    provideHttpClientTesting(),
    { provide: ConfirmDialogService, useValue: confirmDialog },
    { provide: NotificationService, useValue: notifications },
];

export const settle = () => TestBed.inject(ApplicationRef).whenStable();

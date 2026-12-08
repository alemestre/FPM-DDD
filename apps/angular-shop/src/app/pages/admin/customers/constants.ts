import type { AdminCustomerResponseDto as Customer } from '@fpm/contracts';
import type { EntitySpecs } from '../../../shared/CRUD/crud';

/** Rubrique clients, partagée par la liste et la fiche. */
export const CUSTOMER_SPECS: EntitySpecs<Customer> = {
    name: 'client',
    key: ['firstName', 'lastName'],
    gender: 'M',
    basePath: 'clients'
};

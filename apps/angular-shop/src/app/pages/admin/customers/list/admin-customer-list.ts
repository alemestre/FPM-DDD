import { AdminCustomerService } from '../../../../services/entities/admin/admin-customer.service';
import { EntitiesList, EntitySortKey } from '../../../../shared/CRUD/entities-list';
import { TableColumns, TableHeaders } from '../../../../components/table/types';
import { EntitiesListComponent } from '../../../../components/entities-list/entities-list.component';
import { TableFiltersDesc } from '../../../../components/table/types.filter';
import type { AdminCustomerResponseDto as Customer } from '@fpm/contracts';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CUSTOMER_SPECS } from '../constants';

/** /admin/clients : liste des clients, filtrable sur la vérification de l'e-mail et l'activation, avec accès à leur fiche. */
@Component({
    selector: 'app-admin-customer-list',
    imports: [EntitiesListComponent],
    templateUrl: './admin-customer-list.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminCustomerList extends EntitiesList<Customer> {
    protected readonly entityService = inject(AdminCustomerService);
    protected readonly entitySpecs = CUSTOMER_SPECS;
    protected override readonly actionsColumn = { editable: false, deletable: false };

    protected _tableHeaders(): TableHeaders<EntitySortKey<Customer>> {
        return [
            {
                titles: [
                    { label: 'Prénom', sortable: true, column: 'firstName' },
                    { label: 'Nom', sortable: true, column: 'lastName' },
                    { label: 'E-mail' },
                    { label: 'Vérification' },
                    { label: 'Téléphone' },
                    { label: 'Adresse' },
                    { label: 'Actions' }
                ]
            }
        ];
    }

    /** Lecture seule : le client gère son profil lui-même, donc seulement « Voir ». */
    protected _xColumns(customer: Customer): TableColumns {
        return [
            { type: 'string', value: customer.firstName, classList: ['fw-medium'] },
            { type: 'string', value: customer.lastName, classList: ['fw-medium'] },
            {
                type: 'href',
                value: customer.email,
                href: `mailto:${customer.email}`,
                classList: ['text-secondary']
            },
            {
                type: 'badge',
                value: customer.emailVerified ? 'Vérifié' : 'En attente',
                badgeClass: customer.emailVerified ? 'text-bg-success' : 'text-bg-warning'
            },
            {
                type: 'href',
                value: customer.phone,
                href: `tel:${customer.phone}`,
                classList: ['text-secondary', 'text-nowrap']
            },
            { type: 'string', value: customer.address.city, classList: ['text-secondary'] }
        ];
    }

    /** Envoyés à l'API tels quels (`?emailVerified=true`) : `name` de l'option est la valeur, `true` ou `false`. */
    protected override _xFilters(): TableFiltersDesc {
        const verificationOptions = [
            { name: 'true', value: 'Vérifié' },
            { name: 'false', value: 'En attente' }
        ];
        const statusOptions = [
            { name: 'true', value: 'Active' },
            { name: 'false', value: 'Inactive' }
        ];
        return [
            {
                name: 'emailVerified',
                label: 'E-mail',
                type: 'select',
                options: verificationOptions
            },
            { name: 'isActive', label: 'Status', type: 'select', options: statusOptions }
        ];
    }
}

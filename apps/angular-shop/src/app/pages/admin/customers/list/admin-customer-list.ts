import type { CustomerListQueryDto, AdminCustomerResponseDto as Customer } from '@fpm/contracts';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CustomerService } from '../../../../services/customer.service';
import { EntityList } from '../../../../shared/CRUD/entity-list';
import { CUSTOMER_SPECS } from '../constants';
import { TableComponent } from '../../../../components/table/table.component';
import { ClientTable } from '../../../../components/table/client-table';
import { TableHeaders, TableRow } from '../../../../components/table/types';

/** Choix du select, avec le filtre envoyé à l'API. */
const VERIFICATION_OPTIONS = [
    { value: 'verified', label: 'E-mail vérifié', filter: { emailVerified: true } },
    { value: 'pending', label: 'E-mail non vérifié', filter: { emailVerified: false } },
    { value: 'all', label: 'Tous les clients', filter: {} },
] as const;

type Verification = (typeof VERIFICATION_OPTIONS)[number]['value'];

const HEADERS: TableHeaders = [
    {
        titles: [
            { label: 'Prénom', sortable: true, key: 'firstName' },
            { label: 'Nom', sortable: true, key: 'lastName' },
            'E-mail',
            'Vérification',
            'Téléphone',
            'Ville',
            'Actions',
        ],
    },
];

/** /admin/clients : liste des clients, filtrée sur la vérification de l'e-mail, avec accès à leur fiche. */
@Component({
    selector: 'app-admin-customer-list',
    imports: [TableComponent],
    templateUrl: './admin-customer-list.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCustomerList extends EntityList<Customer> {
    protected readonly entityService = inject(CustomerService);
    protected readonly entitySpecs = CUSTOMER_SPECS;
    protected readonly verificationOptions = VERIFICATION_OPTIONS;
    /** Par défaut, seulement les clients à l'e-mail vérifié. */
    protected readonly verification = signal<Verification>('verified');
    private readonly filter = computed<CustomerListQueryDto>(
        () =>
            VERIFICATION_OPTIONS.find((option) => option.value === this.verification())?.filter ??
            {},
    );
    protected readonly entitiesResource = this.entityService.customersResource(this.filter);

    /** Pagination et tri par prénom ou nom côté client, dans l'ordre de l'API au départ. */
    protected readonly clientTable = new ClientTable(this.entities, (customer, key) =>
        key === 'lastName' ? customer.lastName : customer.firstName,
    );
    protected readonly tableOptions = computed(() =>
        this.clientTable.options(HEADERS, (customer) => this.toRow(customer)),
    );

    protected selectVerification(value: string): void {
        const option = VERIFICATION_OPTIONS.find((candidate) => candidate.value === value);
        if (option) {
            this.verification.set(option.value);
            this.clientTable.onPageChange(1);
        }
    }

    /** Lecture seule : le client gère son profil lui-même, donc seulement « Voir ». */
    private toRow(customer: Customer): TableRow {
        const fullName = `${customer.firstName} ${customer.lastName}`;
        return {
            id: customer.id,
            columns: [
                { type: 'string', value: customer.firstName, classList: ['fw-medium'] },
                { type: 'string', value: customer.lastName, classList: ['fw-medium'] },
                {
                    type: 'href',
                    value: customer.email,
                    href: `mailto:${customer.email}`,
                    classList: ['text-secondary'],
                },
                {
                    type: 'badge',
                    value: customer.emailVerified ? 'Vérifié' : 'En attente',
                    badgeClass: customer.emailVerified ? 'text-bg-success' : 'text-bg-warning',
                },
                {
                    type: 'href',
                    value: customer.phone,
                    href: `tel:${customer.phone}`,
                    classList: ['text-secondary', 'text-nowrap'],
                },
                { type: 'string', value: customer.address.city, classList: ['text-secondary'] },
                {
                    type: 'actions-icon',
                    classList: ['text-nowrap'],
                    actions: [
                        {
                            type: 'link-icon',
                            href: customer.id,
                            icon: { name: 'bi-eye', label: `Voir ${fullName}` },
                        },
                    ],
                },
            ],
        };
    }
}

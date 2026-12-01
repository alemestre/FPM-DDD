import type { ProducerRequestDto, ProducerResponseDto as Producer } from '@fpm/contracts';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ProducerService } from '../../../../services/producer.service';
import { EntityList } from '../../../../shared/CRUD/entity-list';
import { PRODUCER_SPECS } from '../constants';
import { RouterLink } from '@angular/router';
import { TableComponent } from '../../../../components/table/table.component';
import { ClientTable } from '../../../../components/table/client-table';
import { TableHeaders, TableRow } from '../../../../components/table/types';

const HEADERS: TableHeaders = [
    { titles: [{ label: 'Nom', sortable: true, key: 'name' }, 'Email', 'Statut', 'Actions'] },
];

/** /admin/producteurs : liste des producteurs, avec accès à la fiche et à la modification. */
@Component({
    selector: 'app-admin-producer-list',
    imports: [RouterLink, TableComponent],
    templateUrl: './admin-producer-list.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminProducerList extends EntityList<Producer, ProducerRequestDto> {
    protected readonly entityService = inject(ProducerService);
    protected entitiesResource = this.entityService.adminEntitiesResource();
    protected override entitySpecs = PRODUCER_SPECS;

    /** L'API renvoie tous les producteurs : pagination et tri par nom côté client, dans l'ordre de l'API au départ. */
    protected readonly clientTable = new ClientTable(this.entities, (producer) => producer.name);
    protected readonly tableOptions = computed(() =>
        this.clientTable.options(HEADERS, (producer) => this.toRow(producer)),
    );

    private toRow(producer: Producer): TableRow {
        return {
            id: producer.id,
            columns: [
                { type: 'string', value: producer.name, classList: ['fw-medium'] },
                {
                    type: 'href',
                    value: producer.email,
                    href: `mailto:${producer.email}`,
                    classList: ['text-secondary'],
                },
                {
                    type: 'badge',
                    value: producer.isActive ? 'Actif' : 'Inactif',
                    badgeClass: producer.isActive ? 'text-bg-success' : 'text-bg-secondary',
                },
                {
                    type: 'actions-icon',
                    classList: ['text-nowrap'],
                    actions: [
                        {
                            type: 'link-icon',
                            href: producer.id,
                            icon: { name: 'bi-eye', label: `Voir ${producer.name}` },
                        },
                        {
                            type: 'link-icon',
                            href: `${producer.id}/modifier`,
                            icon: { name: 'bi-pencil', label: `Modifier ${producer.name}` },
                        },
                    ],
                },
            ],
        };
    }
}

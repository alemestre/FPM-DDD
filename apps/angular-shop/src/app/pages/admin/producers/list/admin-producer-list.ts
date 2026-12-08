import { AdminProducerService } from '../../../../services/entities/admin/admin-producer.service';
import type { ProducerRequestDto, ProducerResponseDto as Producer } from '@fpm/contracts';
import { EntitiesList, EntitySortKey } from '../../../../shared/CRUD/entities-list';
import { TableColumns, TableHeaders } from '../../../../components/table/types';
import { EntitiesListComponent } from '../../../../components/entities-list/entities-list.component';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TableFiltersDesc } from '../../../../components/table/types.filter';
import { PRODUCER_SPECS } from '../constants';

/** /admin/producteurs : liste des producteurs, avec accès à la fiche et à la modification. */
@Component({
    selector: 'app-admin-producer-list',
    imports: [EntitiesListComponent],
    templateUrl: './admin-producer-list.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminProducerList extends EntitiesList<Producer, ProducerRequestDto> {
    protected readonly entityService = inject(AdminProducerService);
    protected override entitySpecs = PRODUCER_SPECS;

    //================================================================================================ table //
    protected _tableHeaders(): TableHeaders<EntitySortKey<Producer>> {
        return [
            {
                titles: [
                    { label: 'Nom', sortable: true, column: 'name' },
                    { label: 'Email' },
                    { label: 'Statut' },
                    { label: 'Actions' }
                ]
            }
        ];
    }

    protected _xColumns(producer: Producer): TableColumns {
        return [
            { type: 'string', value: producer.name, classList: ['fw-medium'] },
            {
                type: 'href',
                value: producer.email,
                href: `mailto:${producer.email}`,
                classList: ['text-secondary']
            },
            {
                type: 'badge',
                value: producer.isActive ? 'Actif' : 'Inactif',
                badgeClass: producer.isActive ? 'text-bg-success' : 'text-bg-secondary'
            }
        ];
    }

    protected override _xFilters(): TableFiltersDesc {
        const statusOptions = [
            { name: 'true', value: 'Active' },
            { name: 'false', value: 'Inactive' }
        ];
        return [{ name: 'isActive', label: 'Status', type: 'select', options: statusOptions }];
    }
}

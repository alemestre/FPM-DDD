import { AdminAdministratorService } from '../../../../services/entities/admin/admin-administrator.service';
import type {
    AdministratorRequestDto,
    AdministratorResponseDto as Administrator
} from '@fpm/contracts';
import { EntitiesList, EntitySortKey } from '../../../../shared/CRUD/entities-list';
import { TableColumns, TableHeaders } from '../../../../components/table/types';
import { EntitiesListComponent } from '../../../../components/entities-list/entities-list.component';
import { TableFiltersDesc } from '../../../../components/table/types.filter';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ADMINISTRATOR_SPECS, administratorStatus } from '../constants';

/** /admin/administrateurs : liste des administrateurs, filtrable sur le statut, avec fiche, modification et suppression. */
@Component({
    selector: 'app-administrator-list',
    imports: [EntitiesListComponent],
    templateUrl: './administrator-list.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdministratorList extends EntitiesList<Administrator, AdministratorRequestDto> {
    protected readonly entityService = inject(AdminAdministratorService);
    protected readonly entitySpecs = ADMINISTRATOR_SPECS;
    protected override readonly actionsColumn = { editable: true, deletable: true };

    protected _tableHeaders(): TableHeaders<EntitySortKey<Administrator>> {
        return [
            {
                titles: [
                    { label: 'Prénom', sortable: true, column: 'firstName' },
                    { label: 'Nom', sortable: true, column: 'lastName' },
                    { label: 'E-mail' },
                    { label: 'Statut' },
                    { label: 'Actions' }
                ]
            }
        ];
    }

    protected _xColumns(administrator: Administrator): TableColumns {
        const status = administratorStatus(administrator);
        return [
            { type: 'string', value: administrator.firstName, classList: ['fw-medium'] },
            { type: 'string', value: administrator.lastName, classList: ['fw-medium'] },
            {
                type: 'href',
                value: administrator.email,
                href: `mailto:${administrator.email}`,
                classList: ['text-secondary']
            },
            {
                type: 'badge',
                value: status.label,
                badgeClass: status.badgeClass
            }
        ];
    }

    /** Envoyé à l'API tel quel (`?isActive=true`) : `name` de l'option est la valeur. */
    protected override _xFilters(): TableFiltersDesc {
        const statusOptions = [
            { name: 'true', value: 'Actif' },
            { name: 'false', value: 'Inactif' }
        ];
        return [{ name: 'isActive', label: 'Statut', type: 'select', options: statusOptions }];
    }
}

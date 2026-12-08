import { EntitiesListComponent } from '../../../../components/entities-list/entities-list.component';
import { AdminOrderService } from '../../../../services/entities/admin/admin-order.service';
import { EntitiesList, EntitySortKey } from '../../../../shared/CRUD/entities-list';
import { TableColumns, TableHeaders } from '../../../../components/table/types';
import { TableFiltersDesc } from '../../../../components/table/types.filter';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { OrderResponseDto as Order } from '@fpm/contracts';
import { STATUS_BADGES } from '../../../profile/orders/orders';
import { formatPrice } from '../../products/constants';
import { formatDateTime, formatDay, ORDER_SPECS } from '../constants';

/**
 * /admin/commandes : commandes de tous les clients et invités, les plus récentes en premier,
 * filtrables sur le statut, avec accès à leur fiche. Ni ajout, ni modification, ni suppression.
 */
@Component({
    selector: 'app-admin-order-list',
    imports: [EntitiesListComponent],
    templateUrl: './admin-order-list.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminOrderList extends EntitiesList<Order> {
    protected readonly entityService = inject(AdminOrderService);
    protected readonly entitySpecs = ORDER_SPECS;
    protected override readonly actionsColumn = { editable: false, deletable: false };

    protected _tableHeaders(): TableHeaders<EntitySortKey<Order>> {
        return [
            {
                titles: [
                    { label: 'Numéro', sortable: true, column: 'number' },
                    { label: 'Passée le', sortable: true, column: 'createdAt' },
                    { label: 'Client' },
                    { label: 'Retrait prévu', sortable: true, column: 'estimatedPickupDate' },
                    { label: 'Total TTC', sortable: true, column: 'total' },
                    { label: 'Statut' },
                    { label: 'Actions' }
                ]
            }
        ];
    }

    protected _xColumns(order: Order): TableColumns {
        const status = STATUS_BADGES[order.status];
        const { firstName, lastName } = order.contact;
        return [
            { type: 'string', value: order.number, classList: ['fw-medium', 'text-nowrap'] },
            { type: 'string', value: formatDateTime(order.createdAt), classList: ['text-nowrap'] },
            { type: 'string', value: `${firstName} ${lastName}` },
            {
                type: 'string',
                value: formatDay(order.estimatedPickupDate),
                classList: ['text-secondary', 'text-nowrap']
            },
            { type: 'string', value: formatPrice(order.total), classList: ['text-nowrap'] },
            { type: 'badge', value: status.label, badgeClass: status.classes }
        ];
    }

    /** Envoyé à l'API tel quel (`?status=PENDING`) : `name` de l'option est le statut. */
    protected override _xFilters(): TableFiltersDesc {
        const statusOptions = Object.entries(STATUS_BADGES).map(([status, badge]) => ({
            name: status,
            value: badge.label
        }));
        return [{ name: 'status', label: 'Statut', type: 'select', options: statusOptions }];
    }
}

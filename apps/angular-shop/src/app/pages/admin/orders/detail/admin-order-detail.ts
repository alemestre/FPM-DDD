import { AdminOrderService } from '../../../../services/entities/admin/admin-order.service';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { EntityDetail } from '../../../../shared/CRUD/entity-detail';
import type { OrderResponseDto as Order } from '@fpm/contracts';
import { STATUS_BADGES } from '../../../profile/orders/orders';
import { formatPrice } from '../../products/constants';
import { formatDateTime, formatDay, ORDER_SPECS } from '../constants';
import { RouterLink } from '@angular/router';

/** /admin/commandes/:id : fiche d'une commande, en lecture seule. */
@Component({
    selector: 'app-admin-order-detail',
    imports: [RouterLink],
    templateUrl: './admin-order-detail.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminOrderDetail extends EntityDetail<Order> {
    protected readonly entityService = inject(AdminOrderService);
    protected readonly entitySpecs = ORDER_SPECS;
    protected readonly entityResource = this.entityService.entityResourceById(this.id);

    protected readonly badge = computed(() => {
        const order = this.entity();
        return order ? STATUS_BADGES[order.status] : undefined;
    });

    protected readonly formatPrice = formatPrice;
    protected readonly formatDateTime = formatDateTime;
    protected readonly formatDay = formatDay;
}

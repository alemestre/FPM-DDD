import { OrderResponseSchema, type OrderResponseDto as Order } from '@fpm/contracts';
import { AdminEntityService } from '../../../shared/abstract-admin-entity.service';
import { CONSTANTS } from '../../../shared/constant';
import { Injectable } from '@angular/core';

/**
 * Commandes de tous les clients et invités, vues par l'admin, sur `/admin/orders`.
 * Pas de création ni de suppression : un client passe sa commande, l'admin l'annule.
 */
@Injectable({
    providedIn: 'root'
})
export class AdminOrderService extends AdminEntityService<Order> {
    protected readonly backendNodes = [CONSTANTS.API_END_POINTS.ORDERS];
    protected readonly entitySchema = OrderResponseSchema;
}

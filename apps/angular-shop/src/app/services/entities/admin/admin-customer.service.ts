import {
    AdminCustomerResponseSchema,
    type AdminCustomerResponseDto as Customer
} from '@fpm/contracts';
import { AdminEntityService } from '../../../shared/abstract-admin-entity.service';
import { CONSTANTS } from '../../../shared/constant';
import { Injectable } from '@angular/core';

/**
 * Clients vus par l'admin, en lecture seule : ils s'inscrivent et gèrent leur profil eux-mêmes.
 */
@Injectable({
    providedIn: 'root'
})
export class AdminCustomerService extends AdminEntityService<Customer> {
    protected readonly backendNodes = [CONSTANTS.API_END_POINTS.CUSTOMERS];
    protected readonly entitySchema = AdminCustomerResponseSchema;
}

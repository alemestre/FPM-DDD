import type { AdminCustomerResponseDto as Customer } from '@fpm/contracts';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AdminCustomerService } from '../../../../services/entities/admin/admin-customer.service';
import { EntityDetail } from '../../../../shared/CRUD/entity-detail';
import { CUSTOMER_SPECS } from '../constants';
import { RouterLink } from '@angular/router';

/** /admin/clients/:id : fiche d'un client, en lecture seule. */
@Component({
    selector: 'app-admin-customer-detail',
    imports: [RouterLink],
    templateUrl: './admin-customer-detail.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminCustomerDetail extends EntityDetail<Customer> {
    protected readonly entityService = inject(AdminCustomerService);
    protected readonly entitySpecs = CUSTOMER_SPECS;
    protected readonly entityResource = this.entityService.entityResourceById(this.id);
}

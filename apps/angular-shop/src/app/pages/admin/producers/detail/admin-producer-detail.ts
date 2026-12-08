import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AdminProducerService } from '../../../../services/entities/admin/admin-producer.service';
import { EntityDetail } from '../../../../shared/CRUD/entity-detail';
import { ProducerResponseDto as Producer } from '@fpm/contracts';
import { RouterLink } from '@angular/router';
import { PRODUCER_SPECS } from '../constants';

/** /admin/producers/:id : fiche d'un producter. */
@Component({
    selector: 'app-admin-producer-detail',
    imports: [RouterLink],
    templateUrl: './admin-producer-detail.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminProducerDetail extends EntityDetail<Producer> {
    protected readonly entityService = inject(AdminProducerService);
    protected readonly entityResource = this.entityService.entityResourceById(this.id);
    protected override entitySpecs = PRODUCER_SPECS;
}

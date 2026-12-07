import {
    ProducerResponseSchema,
    type ProducerResponseDto as Producer,
    type ProducerRequestDto,
} from '@fpm/contracts';
import { AdminEntityService } from '../../../shared/abstract-admin-entity.service';
import { CONSTANTS } from '../../../shared/constant';
import { Injectable } from '@angular/core';

/** Producteurs de l'espace admin : ressources et CRUD hérités d'`AdminEntityService`. */
@Injectable({
    providedIn: 'root',
})
export class AdminProducerService extends AdminEntityService<Producer, ProducerRequestDto> {
    protected readonly backendNodes = [CONSTANTS.API_END_POINTS.PRODUCERS];
    protected readonly entitySchema = ProducerResponseSchema;
}

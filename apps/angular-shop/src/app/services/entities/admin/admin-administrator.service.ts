import {
    AdministratorResponseSchema,
    type AdministratorRequestDto,
    type AdministratorResponseDto as Administrator
} from '@fpm/contracts';
import { AdminEntityService } from '../../../shared/abstract-admin-entity.service';
import { Injectable } from '@angular/core';
import { CONSTANTS } from '../../../shared/constant';

/**
 * Administrateurs, sur `/admin/administrators` : ajout, modification, suppression.
 * À l'ajout, l'API envoie au nouvel administrateur un e-mail pour définir son mot de passe.
 */
@Injectable({
    providedIn: 'root'
})
export class AdminAdministratorService extends AdminEntityService<
    Administrator,
    AdministratorRequestDto
> {
    protected readonly backendNodes = [CONSTANTS.API_END_POINTS.ADMINISTRATORS];
    protected readonly entitySchema = AdministratorResponseSchema;
}

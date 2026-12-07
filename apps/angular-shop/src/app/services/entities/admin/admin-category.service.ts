import {
    CategoryResponseSchema,
    type CategoryResponseDto as Category,
    type CategoryRequestDto,
} from '@fpm/contracts';
import { AdminEntityService } from '../../../shared/abstract-admin-entity.service';
import { CONSTANTS } from '../../../shared/constant';
import { Injectable } from '@angular/core';

/**
 * Catégories : CRUD admin (hérité) et routes publiques de la boutique, sans le préfixe `admin`.
 * Les méthodes `*Resource` s'appellent dans un contexte d'injection.
 */
@Injectable({
    providedIn: 'root',
})
export class AdminCategoryService extends AdminEntityService<Category, CategoryRequestDto> {
    protected readonly backendNodes = [CONSTANTS.API_END_POINTS.CATEGORIES];
    protected readonly entitySchema = CategoryResponseSchema;

}

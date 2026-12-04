import { CategoryResponseSchema, type CategoryResponseDto as Category } from '@fpm/contracts';
import { Injectable, type Signal } from '@angular/core';
import { CONSTANTS } from '../../shared/constant';
import { EntityService } from '../../shared/abstract-entity.service';

/**
 * Catégories : CRUD admin (hérité) et routes publiques de la boutique, sans le préfixe `admin`.
 * Les méthodes `*Resource` s'appellent dans un contexte d'injection.
 */
@Injectable({
    providedIn: 'root',
})
export class CategoryService extends EntityService<Category> {
    protected readonly backendNodes = [CONSTANTS.API_END_POINTS.CATEGORIES];
    protected readonly entitySchema = CategoryResponseSchema;

    /** Aucune requête tant que `slug$$` vaut `null`. Recharge quand il change. */
    categoryBySlugResource(slug$$: Signal<string | null>) {
        return this._createEntityResource(() => {
            const slug = slug$$();
            return slug ? ['slug', slug] : undefined;
        });
    }
}

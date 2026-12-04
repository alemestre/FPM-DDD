import {
    ProductWithProducerResponseSchema,
    type ProductWithProducerResponseDto as Product,
} from '@fpm/contracts';
import { EntityService } from '../../shared/abstract-entity.service';
import { computed, Injectable, signal, type Signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { CONSTANTS } from '../../shared/constant';

/**
 * Produits du catalogue public (`/products`, sans le préfixe `admin`), validés par le schéma de réponse.
 * Le CRUD admin est dans `AdminProductService`.
 * Les méthodes `*Resource` s'appellent dans un contexte d'injection.
 */
@Injectable({
    providedIn: 'root',
})
export class ProductService extends EntityService<Product> {
    protected readonly backendNodes = [CONSTANTS.API_END_POINTS.PRODUCTS];
    protected readonly entitySchema = ProductWithProducerResponseSchema;

    availableProductsResource() {
        return this.entitiesResource(signal({ isAvailable: true }));
    }

    /** Recharge quand `categoryId` change. */
    activeProductsByCategoryResource(categoryId: Signal<string>) {
        return this.entitiesResource(
            computed(() => ({ categoryId: categoryId(), isAvailable: true })),
        );
    }

    /**
     * Un seul appel, à la demande (par exemple au clic) : les produits qui existent parmi `ids`,
     * disponibles ou non. Les ids inconnus sont absents de la réponse.
     */
    productsByIds(ids: readonly string[]): Observable<Product[]> {
        return this._requestBackendService.get$(this._validateEntities, this.backendNodes, {
            productIds: [...ids],
        });
    }
}

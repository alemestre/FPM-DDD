import {
    ProductResponseSchema,
    ProductWithProducerResponseSchema,
    type ProductRequestDto,
    type ProductResponseDto,
    type ProductWithProducerResponseDto as Product,
} from '@fpm/contracts';
import { AdminEntityService } from '../../../shared/abstract-admin-entity.service';
import { validateApiDto } from '../../../shared/dto/validator';
import { CONSTANTS } from '../../../shared/constant';
import { map, type Observable } from 'rxjs';
import { Injectable } from '@angular/core';

/** Sens d'un mouvement de stock : `restock` l'augmente, `withdraw` le diminue. */
export type StockMovement = 'restock' | 'withdraw';

/**
 * Produits de l'espace admin, sur `/admin/products` : ressources et CRUD hérités d'`AdminEntityService`.
 * Création et modification renvoient le produit avec son producteur, comme les lectures.
 */
@Injectable({
    providedIn: 'root',
})
export class AdminProductService extends AdminEntityService<Product, ProductRequestDto> {
    protected readonly backendNodes = [CONSTANTS.API_END_POINTS.PRODUCTS];
    protected readonly entitySchema = ProductWithProducerResponseSchema;

    /**
     * POST /admin/products/:id/restock ou /withdraw. Renvoie le produit sans son producteur.
     * 400 si un retrait ferait passer le stock sous le stock minimum.
     */
    moveStock(
        id: string,
        movement: StockMovement,
        quantity: number,
    ): Observable<ProductResponseDto> {
        return this.httpClient
            .post<unknown>(
                this.buildRequestBackendUrl([id, movement]),
                { quantity },
                { withCredentials: true },
            )
            .pipe(map(validateApiDto(ProductResponseSchema)));
    }
}

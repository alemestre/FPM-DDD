import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { ProductRequestDto, ProductWithProducerResponseDto as Product } from '@fpm/contracts';
import { CategoryService } from '../../../../services/entities/category.service';
import { formatContent, formatPrice, PRODUCT_SPECS, PRODUCT_UNIT_LABELS } from '../constants';
import { EntityDetail } from '../../../../shared/CRUD/entity-detail';
import { apiErrorMessage } from '../../../../shared/utils/tools';
import {
    AdminProductService,
    type StockMovement
} from '../../../../services/entities/admin/admin-product.service';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

/**
 * /admin/produits/:id : fiche d'un produit, avec ses mouvements de stock (réapprovisionner, retirer).
 * Pas de suppression : un produit se rend indisponible depuis le formulaire.
 */
@Component({
    selector: 'app-admin-product-detail',
    imports: [RouterLink],
    templateUrl: './admin-product-detail.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminProductDetail extends EntityDetail<Product, ProductRequestDto> {
    protected readonly entityService = inject(AdminProductService);
    protected readonly entityResource = this.entityService.entityResourceById(this.id);
    protected override entitySpecs = PRODUCT_SPECS;

    /** Le produit ne porte que l'id de sa catégorie : son nom est lu à part. */
    protected categoryId = computed(() => this.entity()?.categoryId ?? null);
    private readonly categoryResource = inject(CategoryService).entityResourceById(this.categoryId);
    protected readonly categoryName = computed(() =>
        this.categoryResource.hasValue() ? this.categoryResource.value().name : null
    );

    protected readonly unitLabels = PRODUCT_UNIT_LABELS;
    protected readonly formatPrice = formatPrice;
    protected readonly formatContent = formatContent;

    //======================================================================================== stock movement //
    protected readonly quantity = signal(1);
    protected readonly isQuantityValid = computed(() => {
        const quantity = this.quantity();
        return Number.isSafeInteger(quantity) && quantity >= 1;
    });
    protected readonly isMoving = signal(false);

    protected onQuantityChange(value: string): void {
        this.quantity.set(Number(value));
    }

    /** Réapprovisionne ou retire `quantity()`, puis recharge la fiche. L'API refuse un stock sous le minimum. */
    protected async moveStock(movement: StockMovement): Promise<void> {
        const product = this.entity();
        if (!product || !this.isQuantityValid() || this.isMoving()) return;

        this.isMoving.set(true);
        try {
            const { stock } = await firstValueFrom(
                this.entityService.moveStock(product.id, movement, this.quantity())
            );
            this.notificationService.showSuccess(`Stock de « ${product.name} » : ${stock}`);
            this.quantity.set(1);
            this.entityResource.reload();
        } catch (error) {
            this.notificationService.showError(
                apiErrorMessage(error, 'Le stock n’a pas pu être modifié.')
            );
        } finally {
            this.isMoving.set(false);
        }
    }
}

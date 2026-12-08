import { EntitiesListComponent } from '../../../../components/entities-list/entities-list.component';
import type { ProductRequestDto, ProductWithProducerResponseDto as Product } from '@fpm/contracts';
import { AdminProducerService } from '../../../../services/entities/admin/admin-producer.service';
import { AdminCategoryService } from '../../../../services/entities/admin/admin-category.service';
import { AdminProductService } from '../../../../services/entities/admin/admin-product.service';
import { EntitiesList, EntitySortKey } from '../../../../shared/CRUD/entities-list';
import { TableColumns, TableHeaders } from '../../../../components/table/types';
import { TableFiltersDesc } from '../../../../components/table/types.filter';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { formatPrice, PRODUCT_SPECS } from '../constants';
import { upperFirst } from 'lodash';

/**
 * /admin/produits : liste des produits, filtrable sur la disponibilité et la catégorie,
 * avec accès à la fiche et à la modification. Pas de suppression : un produit se rend indisponible.
 */
@Component({
    selector: 'app-admin-product-list',
    imports: [EntitiesListComponent],
    templateUrl: './admin-product-list.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminProductList extends EntitiesList<Product, ProductRequestDto> {
    private readonly categoriesResource = inject(AdminCategoryService).entitiesResource();
    private readonly producersResource = inject(AdminProducerService).entitiesResource();
    protected readonly entityService = inject(AdminProductService);
    protected override entitySpecs = PRODUCT_SPECS;

    //================================================================================================ table //
    protected _tableHeaders(): TableHeaders<EntitySortKey<Product>> {
        return [
            {
                titles: [
                    { label: 'Nom', sortable: true, column: 'name' },
                    { label: 'Producteur' },
                    { label: 'Prix HT', sortable: true, column: 'price' },
                    { label: 'Stock', sortable: true, column: 'stock' },
                    { label: 'Disponibilité' },
                    { label: 'Actions' }
                ]
            }
        ];
    }

    protected _xColumns(product: Product): TableColumns {
        const isLow = product.stock <= product.minStock;
        return [
            { type: 'string', value: product.name, classList: ['fw-medium'] },
            { type: 'string', value: product.producer.name, classList: ['text-secondary'] },
            { type: 'string', value: formatPrice(product.price), classList: ['text-nowrap'] },
            {
                type: 'badge',
                value: String(product.stock),
                badgeClass: isLow ? 'text-bg-warning' : 'text-bg-light'
            },
            {
                type: 'badge',
                value: product.isAvailable ? 'Disponible' : 'Indisponible',
                badgeClass: product.isAvailable ? 'text-bg-success' : 'text-bg-secondary'
            }
        ];
    }

    //=============================================================================================== filter //
    /** Envoyés à l'API tels quels : `name` de l'option est la valeur (`?isAvailable=true`, `?categoryId=…`). */
    protected categoryOptions = computed(() => {
        const categories = this.categoriesResource.hasValue()
            ? this.categoriesResource.value()
            : [];
        return categories.map((category) => ({
            name: category.id,
            value: upperFirst(category.name)
        }));
    });

    protected producerOptions = computed(() => {
        const producers = this.producersResource.hasValue() ? this.producersResource.value() : [];
        return producers.map((producer) => ({
            name: producer.id,
            value: upperFirst(producer.name)
        }));
    });

    protected override _xFilters(): TableFiltersDesc {
        return [
            {
                name: 'isAvailable',
                label: 'Disponibilité',
                type: 'select',
                options: [
                    { name: 'true', value: 'Disponible' },
                    { name: 'false', value: 'Indisponible' }
                ]
            },
            {
                name: 'categoryId',
                label: 'Catégorie',
                type: 'select',
                options: this.categoryOptions()
            },
            {
                name: 'producerId',
                label: 'Producteur',
                type: 'select',
                options: this.producerOptions()
            }
        ];
    }
}

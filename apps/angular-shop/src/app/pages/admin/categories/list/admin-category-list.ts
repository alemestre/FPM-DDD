import { EntitiesListComponent } from '../../../../components/entities-list/entities-list.component';
import type { CategoryResponseDto as Category, CategoryRequestDto } from '@fpm/contracts';
import { EntitiesList, EntitySortKey } from '../../../../shared/CRUD/entities-list';
import { TableColumns, TableHeaders } from '../../../../components/table/types';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AdminCategoryService } from '../../../../services/entities/admin/admin-category.service';
import { CATEGORY_SPECS } from '../constants';
import { upperFirst } from 'lodash';

/** /admin/categories : liste des catégories, avec accès à la fiche et à la modification. */
@Component({
    selector: 'app-admin-category-list',
    imports: [EntitiesListComponent],
    templateUrl: './admin-category-list.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminCategoryList extends EntitiesList<Category, CategoryRequestDto> {
    protected readonly entityService = inject(AdminCategoryService);
    protected readonly entitySpecs = CATEGORY_SPECS;

    protected _tableHeaders(): TableHeaders<EntitySortKey<Category>> {
        return [
            {
                titles: [
                    { label: 'Nom', sortable: true, column: 'name' },
                    { label: 'Slug' },
                    { label: 'Actions' }
                ]
            }
        ];
    }

    protected _xColumns(category: Category): TableColumns {
        return [
            {
                type: 'string',
                value: category.name,
                classList: ['fw-medium'],
                formater: (value) => upperFirst(String(value))
            },
            { type: 'string', value: category.slug, classList: ['text-secondary'] }
        ];
    }
}

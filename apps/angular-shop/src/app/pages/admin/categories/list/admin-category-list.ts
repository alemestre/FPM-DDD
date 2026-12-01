import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CategoryService } from '../../../../services/category.service';
import type { CategoryResponseDto as Category, CategoryRequestDto } from '@fpm/contracts';
import { EntityList } from '../../../../shared/CRUD/entity-list';
import { TableComponent } from '../../../../components/table/table.component';
import { ClientTable } from '../../../../components/table/client-table';
import { TableHeaders, TableRow } from '../../../../components/table/types';
import { CATEGORY_SPECS } from '../constants';
import { RouterLink } from '@angular/router';
import { upperFirst } from 'lodash';

const HEADERS: TableHeaders = [
    { titles: [{ label: 'Nom', sortable: true, key: 'name' }, 'Slug', 'Actions'] },
];

/** /admin/categories : liste des catégories, avec accès à la fiche et à la modification. */
@Component({
    selector: 'app-admin-category-list',
    imports: [RouterLink, TableComponent],
    templateUrl: './admin-category-list.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCategoryList extends EntityList<Category, CategoryRequestDto> {
    protected readonly entityService = inject(CategoryService);
    protected readonly entitiesResource = this.entityService.adminEntitiesResource();
    protected readonly entitySpecs = CATEGORY_SPECS;

    /** L'API renvoie toutes les catégories : pagination et tri par nom côté client. */
    protected readonly clientTable = new ClientTable(this.entities, (category) => category.name, {
        key: 'name',
        direction: 'asc',
    });
    protected readonly tableOptions = computed(() =>
        this.clientTable.options(HEADERS, (category) => this.toRow(category)),
    );

    private toRow(category: Category): TableRow {
        return {
            id: category.id,
            columns: [
                {
                    type: 'string',
                    value: category.name,
                    classList: ['fw-medium'],
                    formater: (value) => upperFirst(String(value)),
                },
                { type: 'string', value: category.slug, classList: ['text-secondary'] },
                {
                    type: 'actions-icon',
                    classList: ['text-nowrap'],
                    actions: [
                        {
                            type: 'link-icon',
                            href: category.id,
                            icon: { name: 'bi-eye', label: `Voir ${category.name}` },
                        },
                        {
                            type: 'link-icon',
                            href: `${category.id}/modifier`,
                            icon: { name: 'bi-pencil', label: `Modifier ${category.name}` },
                        },
                    ],
                },
            ],
        };
    }
}

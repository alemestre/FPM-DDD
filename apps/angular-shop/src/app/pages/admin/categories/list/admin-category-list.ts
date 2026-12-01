import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CategoryService } from '../../../../services/category.service';
import type { CategoryResponseDto as Category, CategoryRequestDto } from '@fpm/contracts';
import { EntityList } from '../../../../shared/CRUD/entity-list';
import { TableComponent } from '../../../../components/table/table.component';
import {
    InitialPerPage,
    PerPage,
    TableOptions,
    TableRow,
    TableSort,
} from '../../../../components/table/types';
import { CATEGORY_SPECS } from '../constants';
import { RouterLink } from '@angular/router';
import { upperFirst } from 'lodash';

/** Ordre français : accents et casse ignorés, nombres par valeur. */
const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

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

    /** L'API renvoie toutes les catégories : la pagination se fait côté client. */
    protected readonly currentPage = signal(1);
    protected readonly currentPerPage = signal<PerPage>(InitialPerPage);
    /** Le tri se fait aussi côté client, sur toute la liste, avant le découpage en pages. */
    protected readonly currentSort = signal<TableSort>({ key: 'name', direction: 'asc' });

    private readonly sortedCategories = computed(() => {
        const factor = this.currentSort().direction === 'asc' ? 1 : -1;
        return [...this.entities()].sort((a, b) => factor * collator.compare(a.name, b.name));
    });

    protected readonly tableOptions = computed<TableOptions>(() => {
        const categories = this.sortedCategories();
        const currentPage = this.currentPage();
        const currentPerPage = this.currentPerPage();
        const start = (currentPage - 1) * currentPerPage;

        return {
            table: {
                headers: [
                    {
                        titles: [{ label: 'Nom', sortable: true, key: 'name' }, 'Slug', 'Actions'],
                    },
                ],
                currentPage,
                currentPerPage,
                currentSort: this.currentSort(),
                body: {
                    totalCount: categories.length,
                    rows: categories
                        .slice(start, start + currentPerPage)
                        .map((category) => this.toRow(category)),
                },
            },
        };
    });

    protected onPageChange(page: number): void {
        this.currentPage.set(page);
    }

    protected onPerPageChange(perPage: PerPage): void {
        this.currentPerPage.set(perPage);
        this.currentPage.set(1);
    }

    protected onSortChange(sort: TableSort): void {
        this.currentSort.set(sort);
        this.currentPage.set(1);
    }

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

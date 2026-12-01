import { computed, signal } from '@angular/core';
import { InitialPerPage, PerPage, TableHeaders, TableOptions, TableRow, TableSort } from './types';

/** Ordre français : accents et casse ignorés, nombres par valeur. */
const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

/**
 * Pagination et tri côté client, pour une page qui reçoit toute la liste de l'API.
 * La page garde l'état (comme `currentPage`) et branche les handlers sur les outputs de `app-table`.
 */
export class ClientTable<T> {
    readonly currentPage = signal(1);
    readonly currentPerPage = signal<PerPage>(InitialPerPage);
    readonly currentSort = signal<TableSort | undefined>(undefined);

    /** Lignes de la page courante, triées sur toute la liste avant le découpage. */
    readonly pageItems = computed(() => {
        const start = (this.currentPage() - 1) * this.currentPerPage();
        return this.sortedItems().slice(start, start + this.currentPerPage());
    });

    readonly totalCount = computed(() => this.items().length);

    private readonly sortedItems = computed(() => {
        const sort = this.currentSort();
        if (sort === undefined) return this.items();
        const factor = sort.direction === 'asc' ? 1 : -1;
        return [...this.items()].sort(
            (a, b) =>
                factor * collator.compare(this.sortValue(a, sort.key), this.sortValue(b, sort.key)),
        );
    });

    /**
     * @param items toute la liste, en général `this.entities`
     * @param sortValue valeur comparée pour la clé d'un titre `sortable`
     * @param initialSort tri au chargement ; sans tri, l'ordre de l'API
     */
    constructor(
        private readonly items: () => readonly T[],
        private readonly sortValue: (item: T, key: string) => string,
        initialSort?: TableSort,
    ) {
        this.currentSort.set(initialSort);
    }

    /** Options de `app-table`, à appeler dans un `computed` de la page. */
    options(headers: TableHeaders, toRow: (item: T) => TableRow): TableOptions {
        return {
            table: {
                headers,
                currentPage: this.currentPage(),
                currentPerPage: this.currentPerPage(),
                currentSort: this.currentSort(),
                body: { totalCount: this.totalCount(), rows: this.pageItems().map(toRow) },
            },
        };
    }

    readonly onPageChange = (page: number): void => {
        this.currentPage.set(page);
    };

    readonly onPerPageChange = (perPage: PerPage): void => {
        this.currentPerPage.set(perPage);
        this.currentPage.set(1);
    };

    readonly onSortChange = (sort: TableSort): void => {
        this.currentSort.set(sort);
        this.currentPage.set(1);
    };
}

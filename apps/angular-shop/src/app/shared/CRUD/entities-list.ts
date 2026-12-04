import {
    InitialPerPage,
    PerPage,
    TableBody,
    TableColumnActions,
    TableColumns,
    TableHeaders,
    TableOptions,
    TableSort,
} from '../../components/table/types';
import { TableFiltersDesc, TableFiltersOptions } from '../../components/table/types.filter';
import { ConfirmDialogService } from '../confirm-dialog/confirm-dialog';
import { Filters } from '../../components/table/above/filters/types';
import { filtersToQuery } from '../../components/table/above/filters/filters-to-query';
import {
    computed,
    Directive,
    inject,
    Injector,
    OnInit,
    runInInjectionContext,
    signal,
} from '@angular/core';
import type { GenericEntity } from '@fpm/contracts';
import type { HttpResourceRef } from '@angular/common/http';
import { apiErrorMessage } from '../utils/tools';
import type { JsonObject } from 'type-fest';
import { MaybeUndefined } from '@fpm/types';
import { firstValueFrom } from 'rxjs';
import { Crud } from './crud';

/** Ordre français : accents et casse ignorés, nombres par valeur. */
const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

/** Colonne triable : une propriété de l'entité, nommée par la `column` d'un titre `sortable`. */
export type EntitySortKey<Entity> = Extract<keyof Entity, string>;

/**
 * Page liste d'une rubrique admin : entités chargées, suppression confirmée puis rechargement,
 * et pagination et tri côté client pour `app-table` (l'API renvoie toute la liste).
 * Le template branche `tableOptions()` et les handlers `on*Change` sur les outputs de `app-table`.
 */
@Directive()
export abstract class EntitiesList<Entity extends GenericEntity, Body = Partial<Entity>>
    extends Crud<Entity, Body>
    implements OnInit
{
    // ================================================================================================== injections //
    protected readonly confirmDialog = inject(ConfirmDialogService);
    private readonly injector = inject(Injector);

    // ===================================================================================================== signals //
    // ressource
    /** Créée dans `ngOnInit` : `entityService`, champ de la sous-classe, n'existe pas encore avant. */
    protected entitiesResource!: HttpResourceRef<Entity[] | undefined>;
    protected readonly entities$$ = computed(() =>
        this.entitiesResource.hasValue() ? this.entitiesResource.value() : [],
    );
    protected readonly error$$ = computed(() => this.entitiesResource.error() !== undefined);
    protected readonly isLoading$$ = computed(() => this.entitiesResource.isLoading());

    // état du tableau
    readonly _currentPage$$ = signal(1);
    readonly _currentPerPage$$ = signal<PerPage>(InitialPerPage);
    readonly _currentSort$$ = signal<MaybeUndefined<TableSort<EntitySortKey<Entity>>>>(undefined);
    private readonly _filters$$ = signal<Filters>([]);

    // dérivés
    /** Query envoyée à l'API : la ressource recharge quand elle change. */
    private readonly _query$$ = computed(() => this._buildJsonObjectFromFilters(this._filters$$()));

    readonly totalCount = computed(() => this.entities$$().length);

    private readonly sortedEntities = computed(() => {
        const sort = this._currentSort$$();
        if (sort === undefined) return this.entities$$();
        const factor = sort.direction === 'asc' ? 1 : -1;
        const { column } = sort;
        return [...this.entities$$()].sort((a, b) => {
            const va = this._sortValue(a, column);
            const vb = this._sortValue(b, column);
            // Valeurs vides en dernier, quel que soit le sens du tri.
            if (va == null || vb == null) return va == null ? (vb == null ? 0 : 1) : -1;
            return factor * this._compareValues(va, vb);
        });
    });

    /** Entités de la page courante, triées sur toute la liste avant le découpage. */
    readonly pageEntities = computed(() => {
        const start = (this._currentPage$$() - 1) * this._currentPerPage$$();
        return this.sortedEntities().slice(start, start + this._currentPerPage$$());
    });

    ngOnInit(): void {
        this.entitiesResource = runInInjectionContext(this.injector, () =>
            this.entityService.entitiesResource(this._query$$),
        );
    }

    /** Options de `app-table`. */
    protected readonly tableOptions$$ = computed<TableOptions>(() => {
        const table = {
            headers: this._tableHeaders(),
            body: this._tableBody(),
            currentPage: this._currentPage$$(),
            currentPerPage: this._currentPerPage$$(),
            currentSort: this._currentSort$$(),
        };
        return { table, filters: this._getFilters() };
    });

    // ======================================================================================================= table //
    protected abstract _tableHeaders(): TableHeaders<EntitySortKey<Entity>>;

    /** Cellules de la ligne d'une entité. */
    protected abstract _xColumns(entity: Entity): TableColumns;

    protected readonly actionsColumn = {
        editable: true,
        deletable: false,
    };

    private readonly _xFullColumns = (entity: Entity): TableColumns => {
        const columns = this._xColumns(entity);

        const actions: TableColumnActions = [
            {
                type: 'link-icon',
                href: entity.id,
                icon: { name: 'bi-eye', label: `Voir ${this.labelOf(entity)}` },
            },
        ];

        const { editable, deletable } = this.actionsColumn;

        if (editable) {
            actions.push({
                type: 'link-icon',
                href: `${entity.id}/modifier`,
                icon: { name: 'bi-pencil', label: `Modifier ${this.labelOf(entity)}` },
            });
        }

        if (deletable) {
            // Pas de `confirmAction` : `delete()` demande déjà la confirmation.
            actions.push({
                type: 'action-icon',
                onClick: () => this.delete(entity),
                icon: { name: 'bi-trash', label: `Supprimer ${this.labelOf(entity)}` },
            });
        }

        return [...columns, { type: 'actions-icon', classList: ['text-nowrap'], actions }];
    };

    private readonly _tableBody = (): TableBody => {
        const rows = this.pageEntities().map((entity) => ({
            id: entity.id,
            columns: this._xFullColumns(entity),
        }));
        return { rows, totalCount: this.totalCount() };
    };

    // ================================================================================================== pagination //
    readonly onPageChange = (page: number): void => {
        this._currentPage$$.set(page);
    };

    readonly onPerPageChange = (perPage: PerPage): void => {
        this._currentPerPage$$.set(perPage);
        this._currentPage$$.set(1);
    };

    // ======================================================================================================== sort //
    /** Valeur triée d'une colonne : la propriété elle-même ; à surcharger pour une colonne calculée. */
    protected _sortValue(entity: Entity, column: EntitySortKey<Entity>): unknown {
        return entity[column];
    }

    /** La table renvoie la colonne en `string` : on retrouve la colonne typée dans les titres triables. */
    readonly onSortChange = ({ column, direction }: TableSort): void => {
        const title = this._tableHeaders()
            .flatMap((header) => header.titles)
            .find((candidate) => candidate.sortable === true && candidate.column === column);
        if (title?.sortable !== true) return;
        this._currentSort$$.set({ column: title.column, direction });
        this._currentPage$$.set(1);
    };

    protected _compareValues(a: unknown, b: unknown): number {
        if (typeof a === 'number' && typeof b === 'number') return a - b;
        if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
        return collator.compare(String(a), String(b));
    }

    // ====================================================================================================== filter //
    protected _xFilters(): MaybeUndefined<TableFiltersDesc> {
        return undefined;
    }

    private readonly _getFilters = (): MaybeUndefined<TableFiltersOptions> => {
        const filtersDesc = this._xFilters();
        if (filtersDesc === undefined) return undefined;
        const filtersActive = this._filters$$();
        return { filtersDesc, filtersActive };
    };

    /**
     * Query envoyée à l'API : par défaut un paramètre par filtre actif de la table
     * (`name=value`, ou `name[min]` et `name[max]`). À surcharger pour un filtre propre à la page.
     */
    protected _buildJsonObjectFromFilters(filters: Filters): MaybeUndefined<JsonObject> {
        return filtersToQuery(filters);
    }

    readonly onFilterChange = (filters: Filters): void => {
        this._filters$$.set(filters);
        this._currentPage$$.set(1);
    };

    // ====================================================================================================== delete //
    protected async delete(entity: Entity): Promise<void> {
        if (!(await this.confirmDialog.confirm(this.confirmDeleteOptions(entity)))) {
            return;
        }

        try {
            await firstValueFrom(this.entityService.deleteEntity(entity.id));
            this.notificationService.showSuccess(this.deletedMessage(entity));
            this.entitiesResource.reload();
        } catch (error) {
            this.notificationService.showError(apiErrorMessage(error, this.deleteFailedMessage()));
        }
    }

    onReload(): void {
        this.entitiesResource.reload();
    }
}

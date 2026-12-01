import {
    Icon,
    SortDirection,
    TableColumn,
    TableColumnAction,
    TableDescOptions,
    TableRow,
    TableRows,
    TableSort,
} from '../types';
import { ConfirmDialogService } from '../../../shared/confirm-dialog/confirm-dialog';
import { Component, computed, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
    selector: 'app-table-content',
    imports: [RouterLink, CommonModule],
    templateUrl: './table-content.component.html',
})
export class TableContentComponent {
    // ==================================================================================================== services //
    private readonly confirmDialogService = inject(ConfirmDialogService);

    // ====================================================================================================== inputs //
    public readonly table$$ = input.required<TableDescOptions>();
    public readonly currentPerPage$$ = input.required<number>();
    public readonly currentPage$$ = input.required<number>();

    // ================================================================================================== attributes //
    protected readonly rows$$ = computed<TableRows>(() => this.table$$().body.rows);

    // ===================================================================================================== outputs //
    public readonly sortChange = output<TableSort>();

    // ======================================================================================================== sort //
    /** Titres ramenés à une forme unique : `sortKey` vaut `null` pour une colonne non triable. */
    protected readonly headers$$ = computed(() =>
        (this.table$$().headers ?? []).map((header) => ({
            classList: header.classList ?? [],
            titles: header.titles.map((title) =>
                typeof title === 'string'
                    ? { label: title, sortKey: null }
                    : { label: title.label, sortKey: title.sortable ? title.key : null },
            ),
        })),
    );

    protected sortDirection(key: string): SortDirection | null {
        const sort = this.table$$().currentSort;
        return sort?.key === key ? sort.direction : null;
    }

    protected ariaSort(key: string | null): 'ascending' | 'descending' | 'none' | null {
        if (key === null) return null;
        const direction = this.sortDirection(key);
        if (direction === null) return 'none';
        return direction === 'asc' ? 'ascending' : 'descending';
    }

    /** Premier clic : tri croissant ; clic suivant sur la même colonne : inverse le sens. */
    protected sortBy(key: string): void {
        const direction = this.sortDirection(key) === 'asc' ? 'desc' : 'asc';
        this.sortChange.emit({ key, direction });
    }

    protected iconClasses({ name, classList = [] }: Icon): string[] {
        return ['bi', name, ...classList];
    }

    async confirmAction({ confirmAction, onClick }: TableColumnAction) {
        if (confirmAction !== undefined) {
            const confirm = await this.confirmDialogService.confirm(confirmAction);
            if (!confirm) return;
        }
        onClick();
    }
}

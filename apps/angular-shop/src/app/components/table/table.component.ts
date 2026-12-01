import { TableContentComponent } from './content/table-content.component';
import { TableBelowComponent } from './below/table-below.component';
import { TableAboveComponent } from './above/table-above.component';
import { Component, computed, input, output } from '@angular/core';
import { Filters } from './above/filters/types';
import { PerPage, TableOptions, TableSort } from './types';
import { CommonModule } from '@angular/common';

@Component({
    standalone: true,
    selector: 'app-table',
    imports: [CommonModule, TableBelowComponent, TableAboveComponent, TableContentComponent],
    templateUrl: './table.component.html',
})
export class TableComponent {
    // ====================================================================================================== inputs //
    public readonly options$$ = input.required<TableOptions>();

    // ===================================================================================================== outputs //
    protected readonly perPageChange = output<PerPage>();
    protected readonly applyFilters = output<Filters>();
    protected readonly pageChange = output<number>();
    protected readonly sortChange = output<TableSort>();
    protected readonly reload = output<void>();

    // ================================================================================================== attributes //
    protected readonly currentPerPage$$ = computed(() => this.table$$().currentPerPage);
    protected readonly totalCount$$ = computed(() => this.table$$().body.totalCount);
    protected readonly currentPage$$ = computed(() => this.table$$().currentPage);
    protected readonly filters$$ = computed(() => this.options$$().filters);
    protected readonly table$$ = computed(() => this.options$$().table);

    onPageChange(page: number) {
        this.pageChange.emit(page);
    }

    onPerPageChange(perPage: PerPage) {
        this.perPageChange.emit(perPage);
    }

    onApplyFilters(filters: Filters) {
        this.applyFilters.emit(filters);
    }

    onSortChange(sort: TableSort) {
        this.sortChange.emit(sort);
    }

    onReload() {
        this.reload.emit();
    }
}

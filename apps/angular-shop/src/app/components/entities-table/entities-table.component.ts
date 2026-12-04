import { Component, input, output } from "@angular/core"
import { Filters } from "../table/above/filters/types"
import { PerPage, TableOptions, TableSort } from '../table/types';
import { SpinnerCenterComponent } from '../spinner-center/spinner-center.component';
import { TableComponent } from '../table/table.component';
import { MaybeUndefined } from '@fpm/types';
import { RouterLink } from '@angular/router';
import { EntitiesList } from '../../shared/CRUD/entities-list';

@Component({
    selector: "app-entities-table",
  imports: [
    TableComponent,
    SpinnerCenterComponent
  ],
    templateUrl: "./entities-table.component.html"
})
export class EntitiesTableComponent {
    // ====================================================================================================== inputs //
    public readonly tableOptions$$ = input.required<MaybeUndefined<TableOptions>>()

    // ===================================================================================================== outputs //
    protected readonly perPageChange = output<PerPage>()
    protected readonly applyFilters = output<Filters>()
    protected readonly sortChange = output<TableSort>()
    protected readonly pageChange = output<number>()
    protected readonly create = output<void>()
    protected readonly reload = output<void>()

    // ================================================================================================== attributes //
    onPageChange(page: number) {
        this.pageChange.emit(page)
    }

    onPerPageChange(perPage: PerPage) {
        this.perPageChange.emit(perPage)
    }

    onApplyFilters(filters: Filters) {
        this.applyFilters.emit(filters)
    }

    onReload() {
        this.reload.emit()
    }

    onSortChange(sort: TableSort) {
        this.sortChange.emit(sort)
    }
}

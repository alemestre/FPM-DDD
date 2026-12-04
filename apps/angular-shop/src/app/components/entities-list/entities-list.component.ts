import { Component, computed, input, output } from '@angular/core';

import { TableComponent } from '../table/table.component';
import { RouterLink } from '@angular/router';
import { PerPage, TableOptions, TableSort } from '../table/types';
import { Filters } from '../table/above/filters/types';
import { SpinnerCenterComponent } from '../spinner-center/spinner-center.component';

@Component({
  selector: "app-entities-list",
  imports: [
    TableComponent,
    RouterLink,
    SpinnerCenterComponent
  ],
    templateUrl: "./entities-list.component.html"
})
export class EntitiesListComponent{
   // ====================================================================================================== inputs //
    public readonly tableOptions$$ = input.required<TableOptions>()
    public readonly entityName$$ = input.required<string>()
    public readonly entityGender$$ = input.required<'M' | 'F'>()
    public readonly isLoading$$ = input.required<boolean>()
    public readonly error$$ = input.required<boolean>()

    public readonly totalCount$$ = computed(() => this.tableOptions$$()?.table.body.totalCount ?? 0);
    public readonly newEntityLabel$$ = computed(() => this.entityGender$$() === 'F' ? `Nouvelle ${this.entityName$$()}` : `Nouveau ${this.entityName$$()}`);
    public readonly noRecordMessage$$ = computed(() => this.entityGender$$() === 'F'
      ? `Aucune ${this.entityName$$()} pour l'instant`
      : `Aucun ${this.entityName$$()} pour l'instant`);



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

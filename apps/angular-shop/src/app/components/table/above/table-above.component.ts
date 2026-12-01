import { TableFiltersComponent } from "./filters/table-filters.component"
import { Component, computed, input, output } from "@angular/core"
import { TableFiltersOptions } from "../types.filter"
import { CommonModule } from "@angular/common"
import { MaybeUndefined } from '@fpm/types';
import { Filters } from "./filters/types"

@Component({
    selector: "lib-table-above",
    imports: [
        CommonModule,
        TableFiltersComponent],
    templateUrl: "./table-above.component.html"
})
export class TableAboveComponent {
    // ====================================================================================================== inputs //
    public readonly filtersOptions$$ = input.required<MaybeUndefined<TableFiltersOptions>>()
    public readonly totalCount$$ = input.required<number>()

    // ===================================================================================================== outputs //
    protected readonly applyFilters = output<Filters>()
    protected readonly reload = output<void>()

    // ================================================================================================== attributes //
    protected readonly totalCountDisplay$$ = computed(() => {
        const totalCount = this.totalCount$$()
        if (totalCount === 0)
            return "Aucun résultat"
        return totalCount === 1 ? "1 résultat" : `${totalCount} résultats`
    })

    onApplyFilters(filters: Filters) {
        this.applyFilters.emit(filters)
    }

    onReload() {
        this.reload.emit()
    }
}

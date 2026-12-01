import { NgbDropdown, NgbDropdownMenu, NgbDropdownToggle } from '@ng-bootstrap/ng-bootstrap';
import { Component, input, OnInit, output, signal } from '@angular/core';
import { TableFiltersOptions } from '../../types.filter';
import { Filter, FilterEqual, Filters } from './types';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'lib-table-filters',
    imports: [CommonModule, NgbDropdown, NgbDropdownMenu, NgbDropdownToggle],
    templateUrl: './table-filters.component.html',
})
export class TableFiltersComponent implements OnInit {
    // ====================================================================================================== inputs //
    public readonly options$$ = input.required<TableFiltersOptions>();

    // ===================================================================================================== outputs //
    protected readonly applyFilters = output<Filters>();

    // ================================================================================================== attributes //
    private readonly _activeMapFilters$$ = signal(new Map<string, Filter>());

    ngOnInit() {
        const mapFilters = new Map<string, Filter>();
        for (const filter of this.options$$().filtersActive)
          mapFilters.set(filter.name, filter);
        this._activeMapFilters$$.set(mapFilters);
    }

    protected _getFilter(name: string) {
        return this._activeMapFilters$$().get(name) ?? null;
    }

    private _addFilter(filter: Filter) {
        this._activeMapFilters$$.update((mapFilters) => {
            mapFilters.set(filter.name, filter);
            return new Map<string, Filter>(mapFilters);
        });
    }

    private _removeFilter(name: string) {
        this._activeMapFilters$$.update((mapFilters) => {
            mapFilters.delete(name);
            return new Map<string, Filter>(mapFilters);
        });
    }

    private _removeAllFilters() {
        this._activeMapFilters$$.update(() => new Map<string, Filter>());
    }

    isSetToDefault(name: string) {
        return this._getFilter(name) === null;
    }

    // ====================================================================================================== select //
    protected getSelectedValue(name: string) {
        const filter = this._getFilter(name);
        if (filter === null) return undefined;
        if (filter.operator !== 'equal') throw new Error(`Filter Select ${name} should be equal.`);
        return filter.value;
    }

    onSelectChange(name: string, { currentTarget }: Event) {
        if (!(currentTarget instanceof HTMLSelectElement))
            throw new Error(`${name} is not a valid select.`);
        const { value } = currentTarget;
        if (value === '') {
            this._removeFilter(name);
        } else {
            const filter: FilterEqual = { name, value, operator: 'equal' };
            this._addFilter(filter);
        }
    }

    onApplyFilters() {
        const filters = [...this._activeMapFilters$$().values()];
        this.applyFilters.emit(filters);
    }

    onResetFilters() {
        this._removeAllFilters();
        this.onApplyFilters();
    }

    onRemoveFilter(name: string) {
        this._removeFilter(name);
    }
}

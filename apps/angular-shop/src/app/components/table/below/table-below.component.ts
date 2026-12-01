import { PerPage, PerPageValues } from '../types';
import { Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as _ from 'lodash';

@Component({
    selector: 'app-table-below',
    imports: [CommonModule],
    templateUrl: './table-below.component.html',
})
export class TableBelowComponent {
    // ============================================================================================ inputs / outputs //
    public readonly currentPerPage$$ = input.required<number>();
    public readonly currentPage$$ = input.required<number>();
    public readonly totalCount$$ = input.required<number>();

    protected readonly perPageChange = output<PerPage>();
    protected readonly pageChange = output<number>();

    // =================================================================================================== attributes //
    protected readonly allowedPerPages = PerPageValues;

    protected readonly totalPage$$ = computed(() =>
        _.ceil(this.totalCount$$() / this.currentPerPage$$()),
    );

    protected readonly minPageTemp$$ = computed(() => Math.max(this.currentPage$$() - 1, 1));
    protected readonly maxPage$$ = computed(() =>
        Math.min(this.minPageTemp$$() + 5, this.totalPage$$() + 1),
    );
    protected readonly minPage$$ = computed(() => Math.max(1, this.maxPage$$() - 5));
    protected readonly pages$$ = computed(() => _.range(this.minPage$$(), this.maxPage$$()));

    protected readonly isCurrentPageFirst$$ = computed(() => this.currentPage$$() === 1);
    protected readonly isCurrentPageLast$$ = computed(
        // `>=` : sans résultat, il n'y a aucune page (totalPage = 0) alors que la page courante vaut 1.
        () => this.currentPage$$() >= this.totalPage$$(),
    );

    goToPage(page: number) {
        this.pageChange.emit(page);
    }

    goToPreviousPage() {
        this.goToPage(this.currentPage$$() - 1);
    }

    gotToNextPage() {
        this.goToPage(this.currentPage$$() + 1);
    }

    updatePerPage({ currentTarget }: Event) {
        const value = Number((currentTarget as HTMLSelectElement).value);
        if (this.allowedPerPages.includes(value as PerPage))
            this.perPageChange.emit(value as PerPage);
    }
}

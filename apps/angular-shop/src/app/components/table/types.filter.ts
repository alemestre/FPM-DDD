import type { Filters } from './above/filters/types';

type TableFilterBase<T extends string> = {
    readonly label: string;
    readonly type: T;
    readonly name: string;
};

type TableFilterSelectOption = {
    readonly name: string;
    readonly value: string;
};

export type TableFilterSelect = TableFilterBase<'select'> & {
    readonly multiple?: boolean;
    readonly options: TableFilterSelectOption[];
};

type TableFilterInputText = TableFilterBase<'input-text'>;

export type TableFilterDesc = TableFilterSelect | TableFilterInputText;

export type TableFiltersDesc = TableFilterDesc[];

export type TableFiltersOptions = {
    readonly filtersDesc: TableFiltersDesc;
    readonly filtersActive: Filters;
};

type FilterBase<T extends string> = {
    readonly name: string;
    readonly operator: T;
};

export type FilterEqual = FilterBase<'equal'> & {
    readonly value: string;
};

export type FilterRange = FilterBase<'range'> & {
    readonly min: number;
    readonly max: number;
};

export type Filter = FilterRange | FilterEqual;

export type Filters = Filter[];

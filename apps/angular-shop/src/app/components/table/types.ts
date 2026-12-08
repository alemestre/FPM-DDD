import type { TableFiltersOptions } from './types.filter';
import { MaybeNullish } from '@fpm/types';

export type PerPage = 10 | 25 | 50;

export const PerPageValues: PerPage[] = [10, 25, 50];

export const InitialPerPage: PerPage = 10;

export type SortDirection = 'asc' | 'desc';

/** Tri demandé par un clic sur un titre `sortable` ; c'est la page qui trie les lignes. */
export type TableSort<SortKey extends string = string> = {
    readonly column: SortKey;
    readonly direction: SortDirection;
};

/** Titre de colonne. `sortable: true` affiche les flèches de tri, et `column` identifie la colonne dans `TableSort`. */
export type TableTitle<SortKey extends string = string> =
    | { readonly label: string; readonly sortable?: false }
    | { readonly label: string; readonly sortable: true; readonly column: SortKey };

export type TableHeader<SortKey extends string = string> = {
    readonly titles: TableTitle<SortKey>[];
    readonly classList?: string[];
};

export type TableHeaders<SortKey extends string = string> = TableHeader<SortKey>[];

export type TableColumnDatetime = {
    readonly type: 'datetime';
    readonly value: Date;
    readonly formater?: (value: Date) => unknown;
};

export type TableColumString = {
    readonly type: 'string';
    readonly value: MaybeNullish<string | number>;
    readonly formater?: (value: MaybeNullish<string | number>) => unknown;
};

export type TableColumEmpty = {
    readonly type: 'empty';
};

export type TableColumnBoolean = {
    readonly type: 'boolean';
    readonly value: boolean;
    readonly formater: (value: boolean) => unknown;
};

export type Icon = {
    readonly name: string;
    readonly classList?: string[];
    /** Texte de l'`aria-label` et du `title`, pour les icônes cliquables. */
    readonly label?: string;
};

export type TableColumnIcon = {
    readonly type: 'icon';
    readonly icon: Icon;
};

export type TableColumnAction = {
    readonly onClick: () => void;
    readonly confirmAction?: {
        readonly message: string;
        readonly title: string;
    };
};

export type TableColumnActionIcon = TableColumnAction & {
    readonly type: 'action-icon';
    readonly icon: Icon;
};

export type TableColumnActions = (TableColumnActionIcon | TableColumnLinkIcon)[];

export type TableColumnActionsIcon = {
    readonly type: 'actions-icon';
    readonly actions: TableColumnActions;
};

export type TableColumnLinkIcon = {
    readonly type: 'link-icon';
    readonly icon: Icon;
    readonly href: string;
};

export type TableColumnLink = {
    readonly type: 'link';
    readonly value: string | number;
    readonly onClick: () => void;
};

/** Lien hors de l'application, par exemple `mailto:` ou `tel:`. */
export type TableColumnHref = {
    readonly type: 'href';
    readonly value: string;
    readonly href: string;
};

/** Valeur dans un badge Bootstrap, par exemple `text-bg-success`. */
export type TableColumnBadge = {
    readonly type: 'badge';
    readonly value: string;
    readonly badgeClass: string;
};

export type TableColumn = {
    readonly classList?: string[];
    readonly colspan?: number;
} & (
    | TableColumnHref
    | TableColumnBadge
    | TableColumnDatetime
    | TableColumString
    | TableColumnBoolean
    | TableColumEmpty
    | TableColumnIcon
    | TableColumnLink
    | TableColumnLinkIcon
    | TableColumnActionIcon
    | TableColumnActionsIcon
);

export type TableColumns = TableColumn[];

export type TableRow = {
    readonly columns: TableColumns;
    readonly id: string;
};

export type TableRows = TableRow[];

export type TableBody = {
    readonly rows: TableRows;
    readonly totalCount: number;
};

export type TableActionOptions = {
    readonly label: string;
    readonly onClick: () => void;
};

export type TableActionsOptions = TableActionOptions[];

export type TableDescOptions = {
    readonly headers?: TableHeaders;
    readonly body: TableBody;
    readonly classList?: string[];
    readonly currentPage: number;
    readonly currentPerPage: PerPage;
    /** Tri en cours, pour afficher la flèche active et `aria-sort`. */
    readonly currentSort?: TableSort;
};

// ========================================================================================================= filters //
export type TableOptions = {
    readonly table: TableDescOptions;
    readonly filters?: TableFiltersOptions;
    readonly actions?: TableActionsOptions;
};

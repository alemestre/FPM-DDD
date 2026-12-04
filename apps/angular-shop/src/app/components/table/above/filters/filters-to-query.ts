import type { MaybeUndefined } from '@fpm/types';
import type { JsonObject } from 'type-fest';
import type { Filters } from './types';

/**
 * Filtres actifs d'une table → query de l'API : un paramètre par filtre
 * (`name=value`, ou `name[min]` et `name[max]`). `undefined` sans filtre actif.
 */
export function filtersToQuery(filters: Filters): MaybeUndefined<JsonObject> {
    if (filters.length === 0) return undefined;
    return Object.fromEntries(
        filters.map((filter) =>
            filter.operator === 'equal'
                ? [filter.name, filter.value]
                : [filter.name, { min: filter.min, max: filter.max }],
        ),
    );
}

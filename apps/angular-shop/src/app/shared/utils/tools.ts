import type { Nodes } from './types';
import { HttpErrorResponse } from '@angular/common/http';
import { Dictionary, MaybeFunction } from '@fpm/types';

export function getTotalCountFromHeaders(headers: Dictionary<string | null>) {
    const totalCount = headers['x-total-count'];
    if (totalCount === undefined || totalCount === null) throw new Error('totalCount is undefined');
    return parseInt(totalCount);
}

export function resolveNodesToArray(nodes: Nodes) {
    const resolvedNodes = resolveValue(nodes);
    return typeof resolvedNodes === 'string' ? [resolvedNodes] : resolvedNodes;
}

/**
 * Message à afficher pour une erreur d'appel API : celui que l'API renvoie (`{ message }`, par
 * exemple sur un 409), sinon `fallback`.
 */
export function apiErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
        const message: unknown = error.error?.message;
        if (typeof message === 'string' && message !== '') {
            return message;
        }
    }
    return fallback;
}

export function resolveValue<T>(maybeFunction: MaybeFunction<T>): T {
    return maybeFunction instanceof Function ? maybeFunction() : maybeFunction;
}

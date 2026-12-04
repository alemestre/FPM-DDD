import { HttpClient } from '@angular/common/http';
import { inject, signal, type Signal } from '@angular/core';
import { RequestBackendService } from '../services/request-backend-url.service';
import { MaybeArray, MaybeUndefined } from '@fpm/types';
import { Query, ResourceNodes, ResourceQuery } from './utils/types';
import { resolveValue } from './utils/tools';
import { RequestValidator, validateApiDto } from './dto/validator';
import type { GenericEntity } from '@fpm/contracts';
import { z } from 'zod';

/**
 * Ressources et requêtes d'une rubrique, sur `<préfixe>/<backendNodes>`. Chaque réponse est validée
 * par `entitySchema` : une réponse invalide met la ressource en erreur.
 *
 * Les méthodes `*Resource` renvoient une ressource (chargement, erreur, valeur en signaux) :
 * elles s'appellent dans un contexte d'injection, par exemple à l'initialisation d'un champ de composant.
 */
export abstract class EntityService<Entity extends GenericEntity> {
    protected readonly _requestBackendService = inject(RequestBackendService);
    protected readonly httpClient = inject(HttpClient);
    protected abstract readonly backendNodes: string[];
    /** Schéma de réponse de `@fpm/contracts`, par exemple `CategoryResponseSchema`. */
    protected abstract readonly entitySchema: z.ZodType<Entity>;

    protected get _backendPrefixNodes(): string[] {
        return [];
    }

    protected get _backendNodes() {
        return [...this._backendPrefixNodes, ...this.backendNodes];
    }

    // Getters : `entitySchema` est un champ de la sous-classe, absent pendant l'initialisation de cette classe.
    /** `{ success, data: Entity }` → `Entity`. */
    protected get _validateEntity(): RequestValidator<Entity> {
        return validateApiDto(this.entitySchema);
    }

    /** `{ success, data: Entity[] }` → `Entity[]`. */
    protected get _validateEntities(): RequestValidator<Entity[]> {
        return validateApiDto(z.array(this.entitySchema));
    }

    public buildRequestBackendUrl(nodes: MaybeArray<string> = [], query?: Query) {
        return this._requestBackendService.buildRequestUrl(
            [...this._backendNodes, ...[nodes].flat()],
            query
        );
    }

    // ====================================================================================================== resources
    /** Liste ; les clés de `query$$` deviennent les paramètres de la requête, rechargée quand elle change. */
    entitiesResource(query$$: ResourceQuery = signal(undefined)) {
        return this._createEntitiesResource({ query$$ });
    }

    /** Aucune requête tant que `id$$` vaut `null`. Recharge quand il change. */
    entityResourceById(id$$: Signal<string | null>) {
        return this._createEntityResource(() => id$$() || undefined);
    }

    /**
     * Une entité validée par `entitySchema`. `nodes` est relatif à la rubrique, comme pour `get$` :
     * `['slug', slug]` demande `<préfixe>/<backendNodes>/slug/<slug>`. Sans `nodes` : la rubrique elle-même.
     */
    protected _createEntityResource(nodes: ResourceNodes = []) {
        const validator = this._validateEntity;
        return this._requestBackendService.getResource$$(validator, () => {
            const value = this._resolveResourceNodes(nodes);
            return value ? { nodes: value } : undefined;
        });
    }

    /**
     * Liste validée par `entitySchema`, sur des `nodes` relatifs à la rubrique (par défaut : la rubrique elle-même).
     * Les clés de `query$$` deviennent les paramètres de la requête.
     */
    protected _createEntitiesResource({
        nodes = [],
        query$$ = signal(undefined),
    }: { nodes?: ResourceNodes; query$$?: ResourceQuery } = {}) {
        const validator = this._validateEntities;
        return this._requestBackendService.getResource$$(validator, () => {
            const value = this._resolveResourceNodes(nodes);
            return value ? { nodes: value, query: query$$() } : undefined;
        });
    }

    /** Chemin complet de la ressource ; `undefined` : aucune requête. À lire dans le contexte réactif de la ressource. */
    private _resolveResourceNodes(nodes: ResourceNodes): MaybeUndefined<string[]> {
        const value = resolveValue(nodes);
        return value === undefined ? undefined : [...this._backendNodes, ...[value].flat()];
    }

    // ======================================================================================================== request
    get$<R>(validator: RequestValidator<R>, nodes: MaybeArray<string> = [], query?: Query) {
        return this._requestBackendService.get$<R>(
            validator,
            [...this._backendNodes, ...[nodes].flat()],
            query,
        );
    }

    getWithHeaders$<R>(
        validator: RequestValidator<R>,
        nodes: MaybeArray<string> = [],
        query?: Query,
    ) {
        return this._requestBackendService.getWithHeaders$<R>(
            validator,
            [...this._backendNodes, ...[nodes].flat()],
            query,
        );
    }
}

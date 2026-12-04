import { HttpClient, HttpParams, httpResource } from '@angular/common/http';
import { resolveNodesToArray, resolveValue } from '../shared/utils/tools';
import { Nodes, Query } from '../shared/utils/types';
import { inject, Injectable } from '@angular/core';
import { RequestValidator } from '../shared/dto/validator';
import { Dictionary, MaybeNull, MaybeUndefined } from '@fpm/types';
import { environment } from '../../environments/environment';
import type { JsonObject } from 'type-fest';
import { concatMap, map, Observable } from 'rxjs';
import * as _ from 'lodash';
import qs from 'qs';

/** Requête d'une ressource : chemin sous l'API et paramètres. */
export type ResourceRequest = {
    readonly nodes: Nodes;
    readonly query?: MaybeUndefined<JsonObject>;
};

/** Tableaux répétés (`ids=a&ids=b`), comme `HttpParams`. */
const QS_OPTIONS: qs.IStringifyOptions = { arrayFormat: 'repeat' };

@Injectable({ providedIn: 'root' })
export class RequestBackendService {
    protected readonly _httpClient = inject(HttpClient);
    private readonly _apiUrl = environment.apiUrl;

    // ======================================================================================================= request
    /** La query part en `params`, encodée par `qs` : l'URL reste celle de la ressource. */
    get$<R>(validator: RequestValidator<R>, nodes: Nodes, query?: Query): Observable<R> {
        return this._httpClient
            .get<unknown>(this.buildResourceUrl(nodes), {
                params: this._resolveParams(query),
                observe: 'body',
                responseType: 'json',
                withCredentials: true,
            })
            .pipe(map(validator));
    }

    getWithHeaders$<R>(
        validator: RequestValidator<R>,
        nodes: Nodes,
        query?: Query,
    ): Observable<[R, Dictionary<string | null>]> {
        return this._httpClient
            .get<unknown>(this.buildResourceUrl(nodes), {
                params: this._resolveParams(query),
                observe: 'response',
                responseType: 'json',
                withCredentials: true,
            })
            .pipe(
                concatMap(async (response) => {
                    const body = await validator(response.body);
                    const filteredHeaders: Dictionary<string | null> = _.fromPairs(
                        response.headers
                            .keys()
                            .map((header) => [header, response.headers.get(header)]),
                    );
                    const result: [R, Dictionary<string | null>] = [body, filteredHeaders];
                    return result;
                }),
            );
    }

    post$<D>(nodes: Nodes, data: MaybeNull<D> = null) {
        const url = this.buildRequestUrl(nodes);
        return this._httpClient.post(url, data);
    }

    patch$<D>(nodes: Nodes, data: MaybeNull<D> = null) {
        const url = this.buildRequestUrl(nodes);
        return this._httpClient.patch(url, data);
    }

    delete$(nodes: Nodes, query?: Query) {
        const url = this.buildRequestUrl(nodes, query);
        return this._httpClient.delete(url);
    }

    logout$() {
        return this.post$('logout');
    }

    /** URL complète sous `environment.apiUrl`, avec la query encodée par `qs`. */
    public buildRequestUrl(nodes: Nodes, query?: Query) {
        const path = this.buildResourceUrl(nodes);
        if (query === undefined)
          return path;
        const queryString = qs.stringify(resolveValue(query), QS_OPTIONS);
        return queryString === '' ? path : `${path}?${queryString}`;
    }

    // ====================================================================================================== resource
    /**
     * URL complète sous `environment.apiUrl`, sans query : elle passe par `params`.
     * Chaque node est un segment, encodé ici (`encodeURIComponent`) : un `/` dans un node est donc encodé.
     */
    public buildResourceUrl(nodes: Nodes) {
        return [this._apiUrl, ...resolveNodesToArray(nodes).map(encodeURIComponent)].join('/');
    }

    public buildResourceParams(query: MaybeUndefined<JsonObject>) {
        return new HttpParams({ fromString: qs.stringify(query ?? {}, QS_OPTIONS) });
    }

    private _resolveParams(query: MaybeUndefined<Query>) {
        return this.buildResourceParams(query === undefined ? undefined : resolveValue(query));
    }

    /**
     * Ressource dont la réponse est validée par `validator` : une réponse invalide met la ressource en erreur.
     * `options` est relue à chaque changement des signaux qu'elle lit ; `undefined` : aucune requête.
     * À appeler dans un contexte d'injection.
     */
    getResource$$<R>(
        validator: RequestValidator<R>,
        options: () => MaybeUndefined<ResourceRequest>,
    ) {
        return httpResource<R>(
            () => {
                const value = options();
                if (value === undefined) return undefined;
                return {
                    url: this.buildResourceUrl(value.nodes),
                    params: this.buildResourceParams(value.query),
                    withCredentials: true,
                };
            },
            { parse: validator },
        );
    }
}

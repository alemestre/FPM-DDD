import type { GenericEntity } from '@fpm/contracts';
import { map, type Observable } from 'rxjs';
import { EntityService } from './abstract-entity.service';

/**
 * Appels CRUD d'une rubrique de l'espace admin, sur `/admin/<path>`, avec le cookie de session.
 * `Body` est le corps envoyé en création et en modification : il diffère souvent de l'entité
 * (par exemple, sans l’`id` ni le `slug` calculé par l’API pour une catégorie).
 * Les ressources `entitiesResource` et `entityResource` viennent d'`EntityService`.
 */
export abstract class AdminEntityService<
    Entity extends GenericEntity,
    Body = Partial<Entity>,
> extends EntityService<Entity> {
    protected override get _backendPrefixNodes(): string[] {
        return ['admin'];
    }

    /** 400 si le corps est invalide, 409 en cas de conflit (nom déjà pris…). */
    createEntity(body: Body): Observable<Entity> {
        return this.httpClient
            .post<unknown>(this.buildRequestBackendUrl(), body, { withCredentials: true })
            .pipe(map(this._validateEntity));
    }

    /** PATCH : seuls les champs présents dans `body` changent. */
    updateEntity(id: string, body: Partial<Body>): Observable<Entity> {
        return this.httpClient
            .patch<unknown>(this.buildRequestBackendUrl(id), body, { withCredentials: true })
            .pipe(map(this._validateEntity));
    }

    /** 204 ; 409 si l'entité est encore utilisée ailleurs. */
    deleteEntity(id: string): Observable<void> {
        return this.httpClient.delete<void>(this.buildRequestBackendUrl(id), {
            withCredentials: true,
        });
    }
}

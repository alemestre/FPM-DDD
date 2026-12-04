import { computed, Directive, inject, linkedSignal, signal } from '@angular/core';
import { HttpErrorResponse, type HttpResourceRef } from '@angular/common/http';
import { form, type SchemaPathTree } from '@angular/forms/signals';
import type { GenericEntity } from '@fpm/contracts';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { upperFirst } from 'lodash';
import { Crud } from './crud';
import { apiErrorMessage } from '../utils/tools';

/**
 * Formulaire d'une rubrique admin, pour l'ajout (`nouveau`) et la modification (`:id/modifier`).
 * Le formulaire édite `Model`, par défaut `Body`, le corps envoyé à l'API ; `toBody` passe de l'un à l'autre.
 * Un modèle distinct sert quand le corps a des champs que le formulaire ne peut pas lier tels quels
 * (objet `null`able, champ facultatif…).
 * Après l'enregistrement, ouvre la fiche de l'entité.
 */
@Directive()
export abstract class EntityForm<
    Entity extends GenericEntity,
    Body extends object,
    Model extends object = Body,
> extends Crud<Entity, Body> {
    protected readonly route = inject(ActivatedRoute);
    protected readonly router = inject(Router);

    /** `null` en ajout. */
    protected readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id'))), {
        initialValue: null,
    });
    protected readonly isEdit = computed(() => this.id() !== null);
    /** Fournie par la sous-classe, en général `entityService.entityResource(this.id)`. */
    protected abstract readonly entityResource: HttpResourceRef<Entity | undefined>;
    /** 404, ou 400 pour un id qui n'est pas un UUID : l'entité n'existe pas. */
    protected readonly notFound = computed(() => {
        const error = this.entityResource.error();
        return error instanceof HttpErrorResponse && (error.status === 404 || error.status === 400);
    });

    protected readonly submitError = signal<string | null>(null);

    /** Valeurs initiales du formulaire : vides en ajout, celles de l'entité en modification. */
    protected abstract toModel(entity: Entity | undefined): Model;
    /** Règles de validation du formulaire. */
    protected abstract applySchema(path: SchemaPathTree<Model>): void;
    /** Corps de création ; `return model` quand le formulaire édite directement le corps. */
    protected abstract toBody(model: Model): Body;

    /** Corps de modification (PATCH) : par défaut celui de la création. */
    protected toUpdateBody(model: Model): Partial<Body> {
        return this.toBody(model);
    }

    // Pré-rempli une fois l'entité chargée, puis modifié par le formulaire.
    // Paresseux : n'est lu qu'au rendu, une fois les champs de la sous-classe initialisés.
    // `value()` lève une erreur quand la ressource est en erreur (404…) : on teste `hasValue()` d'abord.
    private readonly model = linkedSignal(() =>
        this.toModel(this.entityResource.hasValue() ? this.entityResource.value() : undefined),
    );

    protected readonly form = form(this.model, (path) => this.applySchema(path), {
        submission: {
            action: async (field) => {
                this.submitError.set(null);
                const id = this.id();
                const model = field().value();

                try {
                    const entity = await firstValueFrom(
                        id
                            ? this.entityService.updateEntity(id, this.toUpdateBody(model))
                            : this.entityService.createEntity(this.toBody(model)),
                    );
                    this.notificationService.showSuccess(
                        `${upperFirst(this.entityName)} ${id ? 'modifié' : 'créé'}${this.genderSuffix}`,
                    );
                    await this.router.navigateByUrl(
                        `/admin/${this.entitySpecs.basePath}/${entity.id}`,
                    );
                } catch (error) {
                    this.submitError.set(
                        apiErrorMessage(
                            error,
                            `${upperFirst(this.theEntity)} n’a pas pu être enregistré${this.genderSuffix}.`,
                        ),
                    );
                }
                return undefined;
            },
        },
    });
}

import {
    email,
    FormField,
    FormRoot,
    minLength,
    required,
    type SchemaPathTree
} from '@angular/forms/signals';
import { AdminAdministratorService } from '../../../../services/entities/admin/admin-administrator.service';
import type {
    AdministratorRequestDto,
    AdministratorResponseDto as Administrator
} from '@fpm/contracts';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EntityForm } from '../../../../shared/CRUD/entity-form';
import { NAME_MIN_LENGTH } from '../../../../shared/constant';
import { ADMINISTRATOR_SPECS } from '../constants';
import { RouterLink } from '@angular/router';

/**
 * Formulaire d'un administrateur : /admin/administrateurs/nouveau (ajout) et /admin/administrateurs/:id/modifier.
 * Pas de mot de passe : à l'ajout, l'API envoie un e-mail pour le définir. Après l'enregistrement, ouvre la fiche.
 */
@Component({
    selector: 'app-administrator-form',
    imports: [FormField, FormRoot, RouterLink],
    templateUrl: './administrator-form.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdministratorForm extends EntityForm<Administrator, AdministratorRequestDto> {
    protected readonly entityService = inject(AdminAdministratorService);
    protected readonly entitySpecs = ADMINISTRATOR_SPECS;
    protected readonly entityResource = this.entityService.entityResourceById(this.id);

    protected toModel(administrator: Administrator | undefined): AdministratorRequestDto {
        return {
            firstName: administrator?.firstName ?? '',
            lastName: administrator?.lastName ?? '',
            email: administrator?.email ?? '',
            isActive: administrator?.isActive ?? true
        };
    }

    /** Le formulaire édite directement le corps. */
    protected toBody(model: AdministratorRequestDto): AdministratorRequestDto {
        return model;
    }

    protected applySchema(path: SchemaPathTree<AdministratorRequestDto>): void {
        required(path.firstName, { message: 'Le prénom est obligatoire.' });
        minLength(path.firstName, NAME_MIN_LENGTH, {
            message: `Le prénom doit contenir au moins ${NAME_MIN_LENGTH} caractères.`
        });
        required(path.lastName, { message: 'Le nom est obligatoire.' });
        minLength(path.lastName, NAME_MIN_LENGTH, {
            message: `Le nom doit contenir au moins ${NAME_MIN_LENGTH} caractères.`
        });
        required(path.email, { message: 'L’e-mail est obligatoire.' });
        email(path.email, { message: 'L’adresse e-mail n’est pas valide.' });
    }
}

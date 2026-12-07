import {
    FormField,
    FormRoot,
    minLength,
    required,
    type SchemaPathTree,
} from '@angular/forms/signals';
import type { CategoryResponseDto as Category, CategoryRequestDto } from '@fpm/contracts';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AdminCategoryService } from '../../../../services/entities/admin/admin-category.service';
import { EntityForm } from '../../../../shared/CRUD/entity-form';
import { NAME_MIN_LENGTH } from '../../../../shared/constant';
import { CATEGORY_SPECS } from '../constants';
import { RouterLink } from '@angular/router';

/**
 * Formulaire d'une catégorie : /admin/categories/nouveau (ajout) et /admin/categories/:id/modifier.
 * Après l'enregistrement, ouvre la fiche de la catégorie.
 */
@Component({
    selector: 'app-admin-category-form',
    imports: [FormField, FormRoot, RouterLink],
    templateUrl: './admin-category-form.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCategoryForm extends EntityForm<Category, CategoryRequestDto> {
    protected readonly entityService = inject(AdminCategoryService);
    protected readonly entitySpecs = CATEGORY_SPECS;
    protected readonly entityResource = this.entityService.entityResourceById(this.id);

    protected toModel(category: Category | undefined): CategoryRequestDto {
        return { name: category?.name ?? '' };
    }

    /** Le formulaire édite directement le corps. */
    protected toBody(model: CategoryRequestDto): CategoryRequestDto {
        return model;
    }

    protected applySchema(path: SchemaPathTree<CategoryRequestDto>): void {
        required(path.name, { message: 'Le nom est obligatoire.' });
        minLength(path.name, NAME_MIN_LENGTH, {
            message: `Le nom doit contenir au moins ${NAME_MIN_LENGTH} caractères.`,
        });
    }
}

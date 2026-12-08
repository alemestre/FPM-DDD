import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
    FormField,
    FormRoot,
    hidden,
    min,
    minLength,
    pattern,
    required,
    validate,
    type SchemaPath,
    type SchemaPathTree
} from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import type {
    MeasureUnitDto,
    ProductRequestDto,
    ProductUnitDto,
    ProductWithProducerResponseDto as Product
} from '@fpm/contracts';
import { AdminProductService } from '../../../../services/entities/admin/admin-product.service';
import { AdminProducerService } from '../../../../services/entities/admin/admin-producer.service';
import { CategoryService } from '../../../../services/entities/category.service';
import { EntityForm } from '../../../../shared/CRUD/entity-form';
import { NAME_MIN_LENGTH } from '../../../../shared/constant';
import { isVatRate, VAT_RATES } from '@fpm/tools';
import {
    formatVatRate,
    MEASURE_UNITS,
    PRODUCT_SPECS,
    PRODUCT_UNIT_LABELS,
    VOLUME_UNITS
} from '../constants';
import { omit } from 'lodash';

/**
 * Valeurs éditées par le formulaire : le contenu de `ProductRequestDto` (objet `null`able) est
 * aplati en champs simples, que `toBody` remet en forme selon l'unité de vente.
 */
export type ProductFormModel = {
    name: string;
    image: string;
    producerId: string;
    categoryId: string;
    /** `null` tant que rien n'est saisi. */
    price: number | null;
    /** Chaîne, comme toute valeur d'un `<select>` : « 5.5 ». */
    vatRate: string;
    stock: number;
    minStock: number;
    unit: ProductUnitDto;
    itemCount: number;
    /** `null` : articles sans taille. */
    itemSizeAmount: number | null;
    itemSizeUnit: MeasureUnitDto;
    isAvailable: boolean;
};

// Règles de contenu de l'API (ProductUnit) : au kilo, pas de contenu ; une bouteille, 1 article
// mesuré en ml ou en l ; une douzaine, 12 articles ; un lot, un contenu obligatoire.
/** Unités où l'on choisit le nombre d'articles. */
const hasItemCount = (unit: ProductUnitDto) =>
    unit === 'LOT' || unit === 'BOTTE' || unit === 'PIECE';

/** Contenu envoyé à l'API, d'après l'unité de vente. */
function toContent(model: ProductFormModel): ProductRequestDto['content'] {
    const { unit, itemCount, itemSizeAmount, itemSizeUnit } = model;
    const itemSize = itemSizeAmount ? { amount: itemSizeAmount, unit: itemSizeUnit } : null;
    switch (unit) {
        case 'KG':
            return null;
        case 'BOUTEILLE':
            return { itemCount: 1, itemSize };
        case 'DOUZAINE':
            return itemSize ? { itemCount: 12, itemSize } : null;
        case 'LOT':
            return { itemCount, itemSize };
        default:
            // BOTTE, PIECE : contenu facultatif.
            return itemSize || itemCount > 1 ? { itemCount, itemSize } : null;
    }
}

const IMAGE_URL_PATTERN = /^https?:\/\/\S+$/;

/**
 * Formulaire d'un produit : /admin/produits/nouveau (ajout) et /admin/produits/:id/modifier.
 * Le stock ne se saisit qu'à l'ajout : il change ensuite depuis la fiche (réapprovisionner, retirer).
 * Après l'enregistrement, ouvre la fiche du produit.
 */
@Component({
    selector: 'app-admin-product-form',
    imports: [FormField, FormRoot, RouterLink],
    templateUrl: './admin-product-form.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminProductForm extends EntityForm<Product, ProductRequestDto, ProductFormModel> {
    protected override entityService = inject(AdminProductService);
    protected override entitySpecs = PRODUCT_SPECS;
    protected entityResource = this.entityService.entityResourceById(this.id);

    private readonly producersResource = inject(AdminProducerService).entitiesResource();
    private readonly categoriesResource = inject(CategoryService).entitiesResource();

    /** Producteurs actifs, plus le producteur actuel du produit s'il a été désactivé. */
    protected readonly producers = computed(() => {
        const producers = this.producersResource.hasValue() ? this.producersResource.value() : [];
        const currentId = this.entityResource.hasValue()
            ? this.entityResource.value()?.producer.id
            : undefined;
        return producers.filter((producer) => producer.isActive || producer.id === currentId);
    });
    protected readonly categories = computed(() =>
        this.categoriesResource.hasValue() ? this.categoriesResource.value() : []
    );

    protected readonly unitOptions = Object.entries(PRODUCT_UNIT_LABELS);
    protected readonly vatRateOptions = VAT_RATES.map((rate) => ({
        value: String(rate),
        label: formatVatRate(rate)
    }));
    /** Une bouteille se mesure en volume. */
    protected readonly measureUnits = computed(() =>
        this.form.unit().value() === 'BOUTEILLE' ? VOLUME_UNITS : MEASURE_UNITS
    );

    protected override toModel(product: Product | undefined): ProductFormModel {
        return {
            name: product?.name ?? '',
            image: product?.image ?? '',
            producerId: product?.producer.id ?? '',
            categoryId: product?.categoryId ?? '',
            price: product?.price ?? null,
            vatRate: String(product?.vatRate ?? 5.5),
            stock: product?.stock ?? 0,
            minStock: product?.minStock ?? 0,
            unit: product?.unit ?? 'KG',
            itemCount: product?.content?.itemCount ?? 1,
            itemSizeAmount: product?.content?.itemSize?.amount ?? null,
            itemSizeUnit: product?.content?.itemSize?.unit ?? 'g',
            isAvailable: product?.isAvailable ?? true
        };
    }

    protected toBody(model: ProductFormModel): ProductRequestDto {
        return {
            name: model.name,
            image: model.image,
            producerId: model.producerId,
            categoryId: model.categoryId,
            // `required` empêche l'envoi tant que le prix est vide.
            price: model.price ?? 0,
            vatRate: Number(model.vatRate),
            stock: model.stock,
            minStock: model.minStock,
            unit: model.unit,
            content: toContent(model),
            isAvailable: model.isAvailable
        };
    }

    /** L'API refuse `stock` en modification : il change par les mouvements de stock de la fiche. */
    protected override toUpdateBody(model: ProductFormModel): Partial<ProductRequestDto> {
        return omit(this.toBody(model), 'stock');
    }

    // Mêmes règles que l'agrégat Product de l'API, pour prévenir avant l'envoi. L'API reste juge :
    // ses messages s'affichent via submitError.
    protected applySchema(path: SchemaPathTree<ProductFormModel>): void {
        required(path.name, { message: 'Le nom est obligatoire.' });
        minLength(path.name, NAME_MIN_LENGTH, {
            message: `Le nom doit contenir au moins ${NAME_MIN_LENGTH} caractères.`
        });

        required(path.image, { message: 'L’image est obligatoire.' });
        pattern(path.image, IMAGE_URL_PATTERN, {
            message: 'L’image doit être une URL commençant par http:// ou https://.'
        });

        required(path.producerId, { message: 'Le producteur est obligatoire.' });
        required(path.categoryId, { message: 'La catégorie est obligatoire.' });

        required(path.price, { message: 'Le prix est obligatoire.' });
        min(path.price, 0.01, { message: 'Le prix doit être strictement positif.' });

        required(path.vatRate, { message: 'Le taux de TVA est obligatoire.' });
        // Un produit existant peut porter un taux qui n'est plus dans la liste.
        validate(path.vatRate, ({ value }) =>
            isVatRate(Number(value()))
                ? undefined
                : {
                      kind: 'vatRate',
                      message: 'Le taux de TVA doit être 20 %, 10 %, 5,5 % ou 2,1 %.'
                  }
        );

        // Le stock ne se saisit qu'à l'ajout.
        hidden(path.stock, () => this.isEdit());
        this.wholeNumber(path.stock, 'Le stock doit être un nombre entier positif ou nul.');
        validate(path.stock, ({ value, valueOf }) =>
            value() < valueOf(path.minStock)
                ? {
                      kind: 'belowMinStock',
                      message: 'Le stock ne peut pas être inférieur au stock minimum.'
                  }
                : undefined
        );
        this.wholeNumber(
            path.minStock,
            'Le stock minimum doit être un nombre entier positif ou nul.'
        );

        hidden(path.itemCount, ({ valueOf }) => !hasItemCount(valueOf(path.unit)));
        min(path.itemCount, 1, { message: 'Le nombre d’articles doit être au moins 1.' });
        this.wholeNumber(path.itemCount, 'Le nombre d’articles doit être un nombre entier.');

        hidden(path.itemSizeAmount, ({ valueOf }) => valueOf(path.unit) === 'KG');
        hidden(path.itemSizeUnit, ({ valueOf }) => valueOf(path.unit) === 'KG');
        // Une bouteille, ou un lot d'un seul article, doit préciser sa mesure.
        required(path.itemSizeAmount, {
            message: 'La mesure est obligatoire pour cette unité.',
            when: ({ valueOf }) => {
                const unit = valueOf(path.unit);
                return unit === 'BOUTEILLE' || (unit === 'LOT' && valueOf(path.itemCount) === 1);
            }
        });
        min(path.itemSizeAmount, 0.001, { message: 'La mesure doit être strictement positive.' });
        validate(path.itemSizeUnit, ({ value, valueOf }) =>
            valueOf(path.unit) === 'BOUTEILLE' && !VOLUME_UNITS.includes(value())
                ? { kind: 'volume', message: 'Une bouteille se mesure en ml ou en l.' }
                : undefined
        );
    }

    /** Entier positif ou nul. */
    private wholeNumber(path: SchemaPath<number>, message: string): void {
        validate(path, ({ value }) =>
            Number.isSafeInteger(value()) && value() >= 0
                ? undefined
                : { kind: 'wholeNumber', message }
        );
    }
}

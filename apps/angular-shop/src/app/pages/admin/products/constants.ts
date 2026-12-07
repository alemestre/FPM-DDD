import type {
    MeasureUnitDto,
    ProductContentDto,
    ProductUnitDto,
    ProductWithProducerResponseDto as Product,
} from '@fpm/contracts';
import type { EntitySpecs } from '../../../shared/CRUD/crud';

/** Rubrique produits, partagée par la liste, la fiche et le formulaire. */
export const PRODUCT_SPECS: EntitySpecs<Product> = {
    name: 'produit',
    key: 'name',
    gender: 'M',
    basePath: 'produits',
};

/** Unités de vente, dans l'ordre du formulaire. */
export const PRODUCT_UNIT_LABELS: Record<ProductUnitDto, string> = {
    KG: 'Au kilo',
    BOTTE: 'À la botte',
    PIECE: 'À la pièce',
    DOUZAINE: 'À la douzaine',
    BOUTEILLE: 'À la bouteille',
    LOT: 'Au lot',
};

export const MEASURE_UNITS: readonly MeasureUnitDto[] = ['g', 'kg', 'ml', 'l'];
export const VOLUME_UNITS: readonly MeasureUnitDto[] = ['ml', 'l'];

// Intl plutôt que CurrencyPipe : aucune locale fr n'est enregistrée dans l'application.
const PRICE_FORMAT = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const QUANTITY_FORMAT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });

export const formatPrice = (amount: number) => PRICE_FORMAT.format(amount);

/** « 5,5 % » */
export const formatVatRate = (rate: number) => `${QUANTITY_FORMAT.format(rate)} %`;

/** « 4 × 125 g », « 75 cl », « 12 articles » ; `null` sans contenu. */
export function formatContent(content: ProductContentDto | null): string | null {
    if (content === null) return null;
    const { itemCount, itemSize } = content;
    if (itemSize === null) return `${itemCount} articles`;
    const size = `${QUANTITY_FORMAT.format(itemSize.amount)} ${itemSize.unit}`;
    return itemCount === 1 ? size : `${itemCount} × ${size}`;
}

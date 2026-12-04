import { MeasureSchema, ProductUnitSchema } from './product.response.dto';
import { z } from 'zod';

/**
 * Corps de création d'un produit : les champs de CreateProductSchema (shop-api).
 * En modification, tous les champs sont facultatifs et `stock` est refusé : il change par
 * POST /admin/products/:id/restock et /withdraw. Les règles (stock ≥ stock minimum, contenu
 * selon l'unité…) sont vérifiées par l'agrégat Product de l'API.
 */
export const ProductRequestSchema = z.object({
    name: z.string(),
    price: z.number(),
    vatRate: z.number(),
    stock: z.number().int(),
    minStock: z.number().int(),
    producerId: z.uuid(),
    categoryId: z.uuid(),
    image: z.url(),
    unit: ProductUnitSchema.optional(),
    /** `itemSize` omis ou `null` : articles sans taille (12 œufs). */
    content: z
        .object({ itemCount: z.number().int(), itemSize: MeasureSchema.nullable().optional() })
        .nullable()
        .optional(),
    isAvailable: z.boolean().optional(),
});

export type ProductRequestDto = z.infer<typeof ProductRequestSchema>;

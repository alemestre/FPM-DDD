import { z } from 'zod';

/** Enveloppe de toute réponse réussie de l'API (`ApiResponseInterceptor` côté shop-api). */
export type ApiResponseDto<T> = {
    readonly success: true;
    readonly data: T;
};

/** Schéma de l'enveloppe autour de `dataSchema` : `{ success: true, data }`. */
export function ApiResponseSchema<T>(dataSchema: z.ZodType<T>) {
    return z.object({
        success: z.literal(true),
        data: dataSchema,
    });
}

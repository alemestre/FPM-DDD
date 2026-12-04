import { ApiResponseSchema } from '@fpm/contracts';
import { z } from 'zod';

/** Valide un corps de réponse brut et renvoie la donnée typée ; lève une erreur s'il est invalide. */
export type RequestValidator<R> = (body: unknown) => R;

/** Corps validé tel quel par `schema`. */
export function validateDto<T>(schema: z.ZodType<T>): RequestValidator<T> {
    return (body: unknown) => schema.parse(body);
}

/** Réponse de l'API `{ success: true, data }` : valide l'enveloppe et `data`, puis renvoie `data`. */
export function validateApiDto<T>(dataSchema: z.ZodType<T>): RequestValidator<T> {
    const schema = ApiResponseSchema(dataSchema);
    return (body: unknown) => schema.parse(body).data;
}

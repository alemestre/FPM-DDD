import { z } from 'zod';

const queryBoolean = () => z.stringbool({ truthy: ['true'], falsy: ['false'] }).optional();

/**
 * Filtres de `GET /admin/customers`. Les paramètres de requête arrivent en texte :
 * `emailVerified=true` ou `false`, `isActive=true` ou `false` ; un filtre absent ne restreint pas la liste.
 */
export const CustomerListQuerySchema = z.object({
    emailVerified: queryBoolean(),
    isActive: queryBoolean(),
});

export type CustomerListQueryDto = z.infer<typeof CustomerListQuerySchema>;

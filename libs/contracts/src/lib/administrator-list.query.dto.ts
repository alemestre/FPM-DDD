import { z } from 'zod';

const queryBoolean = () => z.stringbool({ truthy: ['true'], falsy: ['false'] }).optional();

/**
 * Filtres de `GET /admin/administrators`. Les paramètres de requête arrivent en texte :
 * `isActive=true` ou `false` ; un filtre absent ne restreint pas la liste.
 */
export const AdministratorListQuerySchema = z.object({
    isActive: queryBoolean()
});

export type AdministratorListQueryDto = z.infer<typeof AdministratorListQuerySchema>;

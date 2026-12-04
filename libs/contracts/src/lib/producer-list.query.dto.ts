import { z } from 'zod';

const queryBoolean = () => z.stringbool({ truthy: ['true'], falsy: ['false'] }).optional();

/**
 * Filtres de `GET /admin/producers`. Les paramètres de requête arrivent en texte :
 * `isActive=true` ou `false` ; un filtre absent ne restreint pas la liste.
 */
export const ProducerListQuerySchema = z.object({
    isActive: queryBoolean()
});

export type ProducerListQueryDto = z.infer<typeof ProducerListQuerySchema>;

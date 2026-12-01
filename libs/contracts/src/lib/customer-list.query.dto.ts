import { z } from 'zod';

/**
 * Filtre de `GET /admin/customers`. Les paramètres de requête arrivent en texte :
 * `emailVerified=true` ou `false` ; absent, la liste contient tous les clients.
 */
export const CustomerListQuerySchema = z.object({
    emailVerified: z.stringbool({ truthy: ['true'], falsy: ['false'] }).optional(),
});

export type CustomerListQueryDto = z.infer<typeof CustomerListQuerySchema>;

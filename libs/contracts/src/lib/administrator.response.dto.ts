import { UserResponseSchema } from './user.response.dto';
import { UserRole } from '@fpm/tools';
import { z } from 'zod';

/** `emailVerified` reste à false tant que l'administrateur invité n'a pas choisi son mot de passe. */
export const AdministratorResponseSchema = UserResponseSchema.extend({
    role: z.literal(UserRole.ADMIN),
    isActive: z.boolean(),
    emailVerified: z.boolean()
});

export type AdministratorResponseDto = z.infer<typeof AdministratorResponseSchema>;

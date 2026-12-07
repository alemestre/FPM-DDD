import { UserResponseSchema } from './user.response.dto';
import { UserRole } from '@fpm/tools';
import { z } from 'zod';

export const AdministratorResponseSchema = UserResponseSchema.extend({
    role: z.literal(UserRole.ADMIN),
    isActive: z.boolean()
});

export type AdministratorResponseDto = z.infer<typeof AdministratorResponseSchema>;

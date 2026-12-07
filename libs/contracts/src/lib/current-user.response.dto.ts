import { UserResponseSchema } from './user.response.dto';
import { UserRole } from '@fpm/tools';
import { z } from 'zod';

export const CurrentUserResponseSchema = UserResponseSchema.extend({
    role: z.enum(UserRole)
});

export type CurrentUserResponseDto = z.infer<typeof CurrentUserResponseSchema>;

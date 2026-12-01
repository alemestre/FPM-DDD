import { GenericEntitySchema } from './generic-entity.dto';
import { z } from 'zod';

export const UserResponseSchema = GenericEntitySchema.extend({
    firstName: z.string(),
    lastName: z.string(),
    email: z.email(),
    role: z.string(),
    isActive: z.boolean()
});

export type UserResponseDto = z.infer<typeof UserResponseSchema>;

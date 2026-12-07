import { GenericEntitySchema } from './generic-entity.dto';
import { z } from 'zod';

export const UserResponseSchema = GenericEntitySchema.extend({
    firstName: z.string(),
    lastName: z.string(),
    email: z.email()
});

export type UserResponseDto = z.infer<typeof UserResponseSchema>;

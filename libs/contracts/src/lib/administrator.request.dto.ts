import { UserRequestSchema } from './user.request.dto';
import { z } from 'zod';

/** Body of the administrator requests. The role is implied by the resource: always ADMIN. */
export const AdministratorRequestSchema = UserRequestSchema.extend({
    isActive: z.boolean()
});

export type AdministratorRequestDto = z.infer<typeof AdministratorRequestSchema>;

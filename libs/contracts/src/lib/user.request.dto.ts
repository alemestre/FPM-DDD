import { z } from 'zod';

/** Fields shared by the request bodies of the users (customer, administrator). No `id`: it is in the URL. */
export const UserRequestSchema = z.object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.email()
});

export type UserRequestDto = z.infer<typeof UserRequestSchema>;

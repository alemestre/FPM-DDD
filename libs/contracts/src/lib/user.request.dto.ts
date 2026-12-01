import { z } from 'zod';

export const UserRequestSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  email: z.email(),
  role: z.string(),
  isActive: z.boolean()
});

export type UserRequestDto = z.infer<typeof UserRequestSchema>;

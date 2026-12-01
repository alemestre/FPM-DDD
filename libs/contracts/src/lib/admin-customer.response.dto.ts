import { CustomerProfileResponseSchema } from './customer-profile.response.dto';
import { z } from 'zod';

/** Client vu par l'admin (`/admin/customers`) : son profil, plus l'état de vérification de son e-mail. */
export const AdminCustomerResponseSchema = CustomerProfileResponseSchema.extend({
    emailVerified: z.boolean(),
});

export type AdminCustomerResponseDto = z.infer<typeof AdminCustomerResponseSchema>;

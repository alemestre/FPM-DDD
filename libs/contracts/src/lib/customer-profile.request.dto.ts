import { UserRequestSchema } from './user.request.dto';
import { z } from 'zod';

export const CustomerAddressRequestSchema = z.object({
    line1: z.string(),
    line2: z.string().optional(),
    postalCode: z.string(),
    city: z.string(),
});

/**
 * Body of PATCH /customers/me. The e-mail is not editable from the profile.
 * Phone and postal code rules stay in the domain of the API.
 */
export const CustomerProfileRequestSchema = UserRequestSchema.omit({ email: true }).extend({
    phone: z.string(),
    address: CustomerAddressRequestSchema,
});

export type CustomerAddressRequestDto = z.infer<typeof CustomerAddressRequestSchema>;
export type CustomerProfileRequestDto = z.infer<typeof CustomerProfileRequestSchema>;

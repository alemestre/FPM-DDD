import { UserResponseSchema } from './user.response.dto';
import { z } from 'zod';

export const CustomerAddressResponseSchema = z.object({
    line1: z.string(),
    line2: z.string(),
    postalCode: z.string(),
    city: z.string(),
});

export const CustomerProfileResponseSchema = UserResponseSchema.extend({
    phone: z.string(),
    address: CustomerAddressResponseSchema,
});

export type CustomerAddressResponseDto = z.infer<typeof CustomerAddressResponseSchema>;
export type CustomerProfileResponseDto = z.infer<typeof CustomerProfileResponseSchema>;

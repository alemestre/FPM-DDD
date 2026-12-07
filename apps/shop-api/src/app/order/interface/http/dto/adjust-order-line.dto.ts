import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/** Shape only: the upper bound (the ordered quantity) is a rule of the Order aggregate. */
export const AdjustOrderLineSchema = z.object({
    /** Quantity the shop keeps; 0 removes the product. */
    confirmedQuantity: z.number().int().min(0),
});

export class AdjustOrderLineDto extends createZodDto(AdjustOrderLineSchema) {}

import { AdministratorRequestSchema } from '@fpm/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/** Partial update. Unknown fields (`role`, `id`…) are rejected. */
export const UpdateAdministratorSchema = z.strictObject(AdministratorRequestSchema.shape).partial();

export class UpdateAdministratorDto extends createZodDto(UpdateAdministratorSchema) {}

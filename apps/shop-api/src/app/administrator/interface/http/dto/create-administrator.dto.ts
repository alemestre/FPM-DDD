import { AdministratorRequestSchema } from '@fpm/contracts';
import { createZodDto } from 'nestjs-zod';

/** Shape of the create request. Name and email rules are enforced by the Administrator aggregate. */
export class CreateAdministratorDto extends createZodDto(AdministratorRequestSchema) {}

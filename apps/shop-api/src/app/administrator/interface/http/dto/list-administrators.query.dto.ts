import { AdministratorListQuerySchema } from "@fpm/contracts";
import { createZodDto } from "nestjs-zod";

export class ListAdministratorsQueryDto extends createZodDto(AdministratorListQuerySchema) {}

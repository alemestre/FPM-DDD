import { CustomerListQuerySchema } from "@fpm/contracts";
import { createZodDto } from "nestjs-zod";

export class ListCustomersQueryDto extends createZodDto(CustomerListQuerySchema) {}

import { ProducerListQuerySchema } from "@fpm/contracts";
import { createZodDto } from "nestjs-zod";

export class ListProducersQueryDto extends createZodDto(ProducerListQuerySchema) {}

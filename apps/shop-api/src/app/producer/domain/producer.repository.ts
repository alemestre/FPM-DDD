import { GenericEntityRepository } from '../../shared/domain/generic-entity.repository';
import type { Producer } from './producer.entity';

export interface ProducerListFilter {
    isActive?: boolean;
}

/**
 * Persistence port for the Producer aggregate.
 *
 * Infrastructure adapters implement this abstract class. Application use cases
 * depend on it so the domain stays independent of Prisma or HTTP.
 */
export abstract class ProducerRepository extends GenericEntityRepository<Producer> {
    /**
     * @param filter - `isActive`: only active (`true`) or deactivated (`false`) accounts; an absent filter does not
     * restrict the list.
     * @returns The producers sorted by name.
     */
    abstract override findAll(filter?: ProducerListFilter): Promise<Producer[]>;
}

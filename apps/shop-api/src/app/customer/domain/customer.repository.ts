import type { Customer } from './customer.entity';

export interface CustomerListFilter {
    emailVerified?: boolean;
    isActive?: boolean;
}

/**
 * Persistence port for the Customer aggregate.
 *
 * It does not extend GenericEntityRepository: customers are created by the auth
 * context at registration and are never created or deleted here.
 */
export abstract class CustomerRepository {
    /**
     * @param id - Customer identity (same as the user id).
     * @returns The customer when the user has a customer profile, otherwise `null`.
     */
    abstract findById(id: string): Promise<Customer | null>;

    /**
     * @param filter - `emailVerified` keeps only verified (`true`) or pending (`false`) accounts,
     * `isActive` only active (`true`) or deactivated (`false`) accounts; an absent filter does not
     * restrict the list.
     * @returns The customers sorted by last name, then first name.
     */
    abstract findAll(filter: CustomerListFilter): Promise<Customer[]>;

    /** Persists the profile changes of an existing customer. */
    abstract save(customer: Customer): Promise<void>;
}

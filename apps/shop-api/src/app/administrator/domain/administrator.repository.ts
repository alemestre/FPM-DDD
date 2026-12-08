import type { Administrator } from './administrator.entity';

export interface AdministratorListFilter {
    isActive?: boolean;
}

/**
 * Persistence port for the Administrator aggregate.
 *
 * It does not extend GenericEntityRepository: an administrator spans two tables
 * (the user account and its admin profile), and the port exposes only what the use cases need.
 */
export abstract class AdministratorRepository {
    /** @returns The administrator, or `null` when no admin account has this id. */
    abstract findById(id: string): Promise<Administrator | null>;

    /**
     * @param filter - `isActive` keeps only active (`true`) or deactivated (`false`) accounts;
     * an absent filter does not restrict the list.
     * @returns The administrators sorted by last name, then first name.
     */
    abstract findAll(filter: AdministratorListFilter): Promise<Administrator[]>;

    /**
     * Creates the account without password: it is chosen with the link sent by email.
     * @throws EmailAlreadyUsedError when another account has the same email.
     */
    abstract create(administrator: Administrator): Promise<void>;

    /**
     * Persists the changes of an existing administrator.
     * @throws EmailAlreadyUsedError when another account has the same email.
     */
    abstract save(administrator: Administrator): Promise<void>;

    abstract delete(id: string): Promise<void>;
}

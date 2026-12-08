import {
    AdministratorRepository,
    type AdministratorListFilter
} from '../../domain/administrator.repository';
import { Administrator } from '../../domain/administrator.entity';

/** Shared by the use case specs: an in-memory repository and two administrators. */
export const ALEX_ID = '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a';
export const SAM_ID = '2c4e6a8b-1d3f-4a5b-8c7d-9e0f1a2b3c4d';

export const alex = () =>
    Administrator.reconstitute(ALEX_ID, {
        email: 'alex.martin@example.fr',
        firstName: 'Alex',
        lastName: 'Martin',
        isActive: true,
        emailVerified: true
    });

export const sam = () =>
    Administrator.reconstitute(SAM_ID, {
        email: 'sam.lebris@example.fr',
        firstName: 'Sam',
        lastName: 'Le Bris',
        isActive: false,
        emailVerified: true
    });

export class InMemoryAdministratorRepository extends AdministratorRepository {
    readonly administrators = new Map<string, Administrator>();

    constructor(...administrators: Administrator[]) {
        super();
        administrators.forEach((administrator) =>
            this.administrators.set(administrator.id, administrator)
        );
    }

    async findById(id: string): Promise<Administrator | null> {
        return this.administrators.get(id) ?? null;
    }

    async findAll({ isActive }: AdministratorListFilter): Promise<Administrator[]> {
        return [...this.administrators.values()].filter(
            (administrator) => isActive === undefined || administrator.isActive === isActive
        );
    }

    async create(administrator: Administrator): Promise<void> {
        this.administrators.set(administrator.id, administrator);
    }

    async save(administrator: Administrator): Promise<void> {
        this.administrators.set(administrator.id, administrator);
    }

    async delete(id: string): Promise<void> {
        this.administrators.delete(id);
    }
}

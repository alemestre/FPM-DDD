import { Prisma } from '../../../generated/prisma/client';
import { EmailAlreadyUsedError } from '../../shared/domain/errors/email-already-used.error';
import { UNIQUE_CONSTRAINT_VIOLATION } from '../../shared/infrastructure/prisma-error-codes';
import {
    AdministratorRepository,
    type AdministratorListFilter
} from '../domain/administrator.repository';
import { NO_PASSWORD_HASH } from '../../auth/domain/user.credentials';
import { PrismaService } from '../../../prisma/prisma.service';
import { Administrator } from '../domain/administrator.entity';
import { Injectable } from '@nestjs/common';

/** Names, email and activation live on the user row; the admin row marks the account as an administrator. */
const ADMINISTRATOR_INCLUDE = {
    user: {
        select: {
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
            emailVerified: true
        }
    }
} as const satisfies Prisma.AdminInclude;

type AdministratorRow = Prisma.AdminGetPayload<{ include: typeof ADMINISTRATOR_INCLUDE }>;

@Injectable()
export class PrismaAdministratorRepository implements AdministratorRepository {
    constructor(private readonly prisma: PrismaService) {}

    async findById(id: string): Promise<Administrator | null> {
        const row = await this.prisma.admin.findUnique({
            where: { id },
            include: ADMINISTRATOR_INCLUDE
        });

        return row ? this.toDomain(row) : null;
    }

    async findAll({ isActive }: AdministratorListFilter): Promise<Administrator[]> {
        const rows = await this.prisma.admin.findMany({
            where: isActive === undefined ? {} : { user: { isActive } },
            include: ADMINISTRATOR_INCLUDE,
            orderBy: [{ user: { lastName: 'asc' } }, { user: { firstName: 'asc' } }]
        });

        return rows.map((row) => this.toDomain(row));
    }

    /**
     * The nested create writes the user and its admin profile in one transaction. Without password and with
     * its email unverified, the account cannot log in until the administrator follows the invitation link.
     */
    async create(administrator: Administrator): Promise<void> {
        await this.translateEmailConflict(() =>
            this.prisma.user.create({
                data: {
                    id: administrator.id,
                    email: administrator.email,
                    passwordHash: NO_PASSWORD_HASH,
                    firstName: administrator.firstName,
                    lastName: administrator.lastName,
                    role: 'ADMIN',
                    isActive: administrator.isActive,
                    emailVerified: false,
                    adminProfile: { create: {} }
                }
            })
        );
    }

    async save(administrator: Administrator): Promise<void> {
        await this.translateEmailConflict(() =>
            this.prisma.user.update({
                where: { id: administrator.id },
                data: {
                    email: administrator.email,
                    firstName: administrator.firstName,
                    lastName: administrator.lastName,
                    isActive: administrator.isActive
                }
            })
        );
    }

    /** Deleting the user also deletes its admin row (onDelete: Cascade). */
    async delete(id: string): Promise<void> {
        await this.prisma.user.delete({ where: { id } });
    }

    private async translateEmailConflict(write: () => Promise<unknown>): Promise<void> {
        try {
            await write();
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === UNIQUE_CONSTRAINT_VIOLATION
            ) {
                throw new EmailAlreadyUsedError({ cause: error });
            }
            throw error;
        }
    }

    private toDomain({ id, user }: AdministratorRow): Administrator {
        return Administrator.reconstitute(id, user);
    }
}

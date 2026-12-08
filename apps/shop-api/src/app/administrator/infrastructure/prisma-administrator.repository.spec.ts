import { EmailAlreadyUsedError } from '../../shared/domain/errors/email-already-used.error';
import { PrismaAdministratorRepository } from './prisma-administrator.repository';
import { NO_PASSWORD_HASH } from '../../auth/domain/user.credentials';
import type { PrismaService } from '../../../prisma/prisma.service';
import { Administrator } from '../domain/administrator.entity';
import { Prisma } from '../../../generated/prisma/client';

jest.mock('../../../prisma/prisma.service', () => ({ PrismaService: class {} }));

const ALEX_ID = '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a';
const INCLUDE = {
    user: {
        select: {
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
            emailVerified: true
        }
    }
};

const adminRow = () => ({
    id: ALEX_ID,
    user: {
        email: 'alex.martin@example.fr',
        firstName: 'Alex',
        lastName: 'Martin',
        isActive: true,
        emailVerified: true
    }
});
const alex = () =>
    Administrator.reconstitute(ALEX_ID, {
        email: 'alex.martin@example.fr',
        firstName: 'Alex',
        lastName: 'Martin',
        isActive: true,
        emailVerified: true
    });
const uniqueViolation = () =>
    new Prisma.PrismaClientKnownRequestError('Unique violation', {
        code: 'P2002',
        clientVersion: 'test'
    });

const createPrismaMock = () => ({
    admin: { findUnique: jest.fn(), findMany: jest.fn() },
    user: { create: jest.fn(), update: jest.fn(), delete: jest.fn() }
});

describe('PrismaAdministratorRepository', () => {
    let prisma: ReturnType<typeof createPrismaMock>;
    let repository: PrismaAdministratorRepository;

    beforeEach(() => {
        prisma = createPrismaMock();
        repository = new PrismaAdministratorRepository(prisma as unknown as PrismaService);
    });

    describe('findById', () => {
        it("charge l'administrateur avec le nom, l'e-mail et l'activation de son compte", async () => {
            prisma.admin.findUnique.mockResolvedValue(adminRow());

            const administrator = await repository.findById(ALEX_ID);

            expect(prisma.admin.findUnique).toHaveBeenCalledWith({
                where: { id: ALEX_ID },
                include: INCLUDE
            });
            expect(administrator).toBeInstanceOf(Administrator);
            expect(administrator?.email).toBe('alex.martin@example.fr');
            expect(administrator?.firstName).toBe('Alex');
            expect(administrator?.isActive).toBe(true);
            expect(administrator?.emailVerified).toBe(true);
        });

        it('renvoie null sans ligne admin (compte inconnu ou client)', async () => {
            prisma.admin.findUnique.mockResolvedValue(null);

            expect(await repository.findById(ALEX_ID)).toBeNull();
        });
    });

    describe('findAll', () => {
        it('liste tous les administrateurs, triés par nom puis prénom', async () => {
            prisma.admin.findMany.mockResolvedValue([adminRow()]);

            const administrators = await repository.findAll({});

            expect(prisma.admin.findMany).toHaveBeenCalledWith({
                where: {},
                include: INCLUDE,
                orderBy: [{ user: { lastName: 'asc' } }, { user: { firstName: 'asc' } }]
            });
            expect(administrators.map(({ id }) => id)).toEqual([ALEX_ID]);
        });

        it("filtre sur l'activation du compte", async () => {
            prisma.admin.findMany.mockResolvedValue([]);

            await repository.findAll({ isActive: false });

            expect(prisma.admin.findMany).toHaveBeenCalledWith(
                expect.objectContaining({ where: { user: { isActive: false } } })
            );
        });
    });

    describe('create', () => {
        it('crée le compte administrateur sans mot de passe, avec son e-mail non vérifié et sa ligne admin', async () => {
            await repository.create(alex());

            expect(prisma.user.create).toHaveBeenCalledWith({
                data: {
                    id: ALEX_ID,
                    email: 'alex.martin@example.fr',
                    passwordHash: NO_PASSWORD_HASH,
                    firstName: 'Alex',
                    lastName: 'Martin',
                    role: 'ADMIN',
                    isActive: true,
                    emailVerified: false,
                    adminProfile: { create: {} }
                }
            });
        });

        it("lève EmailAlreadyUsedError si l'e-mail est déjà pris (P2002)", async () => {
            prisma.user.create.mockRejectedValue(uniqueViolation());

            await expect(repository.create(alex())).rejects.toThrow(EmailAlreadyUsedError);
        });

        it('laisse passer les autres erreurs', async () => {
            const failure = new Error('connexion perdue');
            prisma.user.create.mockRejectedValue(failure);

            await expect(repository.create(alex())).rejects.toBe(failure);
        });
    });

    describe('save', () => {
        it("enregistre l'e-mail, les noms et l'activation", async () => {
            const administrator = alex();
            administrator.rename('Alexandra', 'Martin');
            administrator.deactivateBy('another-admin');

            await repository.save(administrator);

            expect(prisma.user.update).toHaveBeenCalledWith({
                where: { id: ALEX_ID },
                data: {
                    email: 'alex.martin@example.fr',
                    firstName: 'Alexandra',
                    lastName: 'Martin',
                    isActive: false
                }
            });
        });

        it('lève EmailAlreadyUsedError si le nouvel e-mail est déjà pris (P2002)', async () => {
            prisma.user.update.mockRejectedValue(uniqueViolation());

            await expect(repository.save(alex())).rejects.toThrow(EmailAlreadyUsedError);
        });
    });

    describe('delete', () => {
        it('supprime le compte, ce qui supprime sa ligne admin', async () => {
            await repository.delete(ALEX_ID);

            expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: ALEX_ID } });
        });
    });
});

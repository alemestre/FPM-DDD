import { DomainValidationErrorFilter } from '../../../shared/interface/http/domain-validation-error.filter';
import { GetCurrentUserUseCase } from '../../../auth/application/use-cases/get-current-user.use-case';
import { JwtCookieAuthGuard } from '../../../auth/interface/http/guards/jwt-cookie-auth.guard';
import { JwtCookieStrategy } from '../../../auth/interface/http/strategies/jwt-cookie.strategy';
import { GetCustomerProfileUseCase } from '../../application/use-cases/get-customer-profile.use-case';
import { PostalAddress } from '../../../shared/domain/value-objects/postal-address.value-object';
import { CustomerRepository, type CustomerListFilter } from '../../domain/customer.repository';
import { ListCustomersUseCase } from '../../application/use-cases/list-customers.use-case';
import { ACCESS_TOKEN_COOKIE } from '../../../auth/interface/http/auth.constants';
import { AdminGuard } from '../../../auth/interface/http/guards/admin.guard';
import { AdminCustomerController } from './admin-customer.controller';
import { Customer } from '../../domain/customer.entity';
import type { INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ZodValidationPipe } from 'nestjs-zod';
import { Test } from '@nestjs/testing';
import { UserRole } from '@fpm/tools';
import cookieParser from 'cookie-parser';

// @nestjs/config est publié en ESM, que ts-jest ne charge pas : seul le jeton ConfigService est utile ici.
jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

const MARIE_ID = '3f0c9a52-8a6e-4c1b-9d57-2b1e7f4a6c10';
const PAUL_ID = '7a1e2b3c-4d5e-4f60-8a9b-0c1d2e3f4a5b';
const ADMIN_ID = '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a';

class InMemoryCustomerRepository extends CustomerRepository {
    readonly customers = new Map<string, Customer>();

    async findById(id: string): Promise<Customer | null> {
        return this.customers.get(id) ?? null;
    }

    async findAll({ emailVerified }: CustomerListFilter): Promise<Customer[]> {
        return [...this.customers.values()].filter(
            (customer) => emailVerified === undefined || customer.emailVerified === emailVerified
        );
    }

    async save(): Promise<void> {
        throw new Error('the admin does not edit customers');
    }
}

const customer = (
    id: string,
    email: string,
    firstName: string,
    lastName: string,
    emailVerified: boolean
) =>
    Customer.reconstitute(
        id,
        email,
        firstName,
        lastName,
        '+33612345678',
        PostalAddress.create({
            line1: '1 rue des Lilas',
            line2: 'Bât. B',
            postalCode: '29000',
            city: 'Quimper'
        }),
        emailVerified
    );

const expectedCustomer = (
    id: string,
    email: string,
    firstName: string,
    lastName: string,
    emailVerified: boolean
) => ({
    id,
    email,
    firstName,
    lastName,
    phone: '+33612345678',
    address: { line1: '1 rue des Lilas', line2: 'Bât. B', postalCode: '29000', city: 'Quimper' },
    emailVerified
});
const MARIE = expectedCustomer(MARIE_ID, 'marie@example.fr', 'Marie', 'Durand', true);
const PAUL = expectedCustomer(PAUL_ID, 'paul@example.fr', 'Paul', 'Le Gall', false);

describe('AdminCustomerController (HTTP)', () => {
    let app: INestApplication;
    let repository: InMemoryCustomerRepository;
    let baseUrl: string;
    let adminCookie: string;
    let customerCookie: string;

    // AdminGuard relit le rôle via ce use case : on le simule plutôt que de monter le contexte auth.
    const getCurrentUser = {
        execute: jest.fn(async (userId: string) => ({
            id: userId,
            role: userId === ADMIN_ID ? UserRole.ADMIN : UserRole.CUSTOMER
        }))
    };

    const requestAs = async (cookie: string | null, method: string, path: string) => {
        const response = await fetch(`${baseUrl}/admin/customers${path}`, {
            method,
            headers: { 'content-type': 'application/json', ...(cookie && { cookie }) }
        });
        const text = await response.text();
        return { status: response.status, body: text ? JSON.parse(text) : undefined };
    };
    const request = (method: string, path: string) => requestAs(adminCookie, method, path);

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [JwtModule.register({ secret: 'test-secret' })],
            controllers: [AdminCustomerController],
            providers: [
                JwtCookieAuthGuard,
                JwtCookieStrategy,
                AdminGuard,
                { provide: GetCurrentUserUseCase, useValue: getCurrentUser },
                { provide: ConfigService, useValue: { getOrThrow: () => 'test-secret' } },
                ListCustomersUseCase,
                GetCustomerProfileUseCase,
                { provide: CustomerRepository, useClass: InMemoryCustomerRepository },
                { provide: APP_PIPE, useClass: ZodValidationPipe },
                { provide: APP_FILTER, useClass: DomainValidationErrorFilter }
            ]
        }).compile();

        app = moduleRef.createNestApplication();
        app.use(cookieParser());
        await app.listen(0);
        baseUrl = await app.getUrl();
        repository = moduleRef.get(CustomerRepository);

        const jwt = moduleRef.get(JwtService);
        adminCookie = `${ACCESS_TOKEN_COOKIE}=${await jwt.signAsync({ sub: ADMIN_ID })}`;
        customerCookie = `${ACCESS_TOKEN_COOKIE}=${await jwt.signAsync({ sub: MARIE_ID })}`;
    });

    beforeEach(() => {
        repository.customers.clear();
        repository.customers.set(
            MARIE_ID,
            customer(MARIE_ID, 'marie@example.fr', 'Marie', 'Durand', true)
        );
        repository.customers.set(
            PAUL_ID,
            customer(PAUL_ID, 'paul@example.fr', 'Paul', 'Le Gall', false)
        );
    });

    afterAll(async () => {
        await app.close();
    });

    describe('accès', () => {
        const routes: [string, string][] = [
            ['GET', ''],
            ['GET', `/${MARIE_ID}`]
        ];

        it.each(routes)('%s %s renvoie 401 sans session', async (method, path) => {
            expect((await requestAs(null, method, path)).status).toBe(401);
        });

        it.each(routes)('%s %s renvoie 403 pour un client', async (method, path) => {
            expect((await requestAs(customerCookie, method, path)).status).toBe(403);
        });
    });

    describe('GET /admin/customers', () => {
        it("liste les clients à l'e-mail vérifié avec ?emailVerified=true", async () => {
            expect(await request('GET', '?emailVerified=true')).toEqual({
                status: 200,
                body: [MARIE]
            });
        });

        it('liste les clients en attente de vérification avec ?emailVerified=false', async () => {
            expect(await request('GET', '?emailVerified=false')).toEqual({
                status: 200,
                body: [PAUL]
            });
        });

        it('liste tous les clients sans filtre', async () => {
            expect(await request('GET', '')).toEqual({ status: 200, body: [MARIE, PAUL] });
        });

        it("renvoie 400 si le filtre n'est pas true ou false", async () => {
            expect((await request('GET', '?emailVerified=oui')).status).toBe(400);
        });
    });

    describe('GET /admin/customers/:id', () => {
        it("renvoie la fiche d'un client", async () => {
            expect(await request('GET', `/${MARIE_ID}`)).toEqual({ status: 200, body: MARIE });
        });

        it("renvoie 404 si le client n'existe pas", async () => {
            expect((await request('GET', `/${ADMIN_ID}`)).status).toBe(404);
        });

        it("renvoie 400 si l'id n'est pas un UUID", async () => {
            expect((await request('GET', '/abc')).status).toBe(400);
        });
    });

    it.each(['POST', 'PATCH', 'DELETE'])(
        "n'expose pas %s : le client gère son profil lui-même (404)",
        async (method) => {
            const path = method === 'POST' ? '' : `/${MARIE_ID}`;

            expect((await request(method, path)).status).toBe(404);
        }
    );
});

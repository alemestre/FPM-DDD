import { GetCurrentUserUseCase } from '../../../auth/application/use-cases/get-current-user.use-case';
import { PostalAddress } from '../../../shared/domain/value-objects/postal-address.value-object';
import { JwtCookieAuthGuard } from '../../../auth/interface/http/guards/jwt-cookie-auth.guard';
import { JwtCookieStrategy } from '../../../auth/interface/http/strategies/jwt-cookie.strategy';
import { ListAllOrdersUseCase } from '../../application/use-cases/list-all-orders.use-case';
import { GetOrderByIdUseCase } from '../../application/use-cases/get-order-by-id.use-case';
import { ACCESS_TOKEN_COOKIE } from '../../../auth/interface/http/auth.constants';
import { AdminGuard } from '../../../auth/interface/http/guards/admin.guard';
import { OrderContact } from '../../domain/order-contact.value-object';
import { OrderNumber } from '../../domain/order-number.value-object';
import { OrderLine } from '../../domain/order-line.value-object';
import { OrderRepository } from '../../domain/order.repository';
import type { OrderStatus } from '../../domain/order-status';
import { AdminOrderController } from './admin-order.controller';
import { Order } from '../../domain/order.entity';
import type { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ZodValidationPipe } from 'nestjs-zod';
import { APP_PIPE } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { UserRole } from '@fpm/tools';
import cookieParser from 'cookie-parser';

// @nestjs/config est publié en ESM, que ts-jest ne charge pas : seul le jeton ConfigService est utile ici.
jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

// uuid est publié en ESM, que ts-jest ne charge pas ; Order l'importe pour les nouvelles commandes.
jest.mock('uuid', () => ({ v4: jest.fn(), validate: jest.fn(() => true) }));

const ADMIN_ID = '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a';
const CUSTOMER_ID = '3f0c9a52-8a6e-4c1b-9d57-2b1e7f4a6c10';
const CUSTOMER_ORDER_ID = '1d5e7f90-2a3b-4c4d-8e5f-6a7b8c9d0e1f';
const GUEST_ORDER_ID = '2e6f8a01-3b4c-4d5e-9f60-7b8c9d0e1f2a';
const UNKNOWN_ID = '7a1e2b3c-4d5e-4f60-8a9b-0c1d2e3f4a5b';

const orderOf = (id: string, sequence: number, customerId: string | null, status: OrderStatus) =>
    Order.reconstitute({
        id,
        number: OrderNumber.of('2026-11', sequence),
        status,
        customerId,
        contact: OrderContact.create({
            firstName: 'Marie',
            lastName: 'Durand',
            email: 'marie@example.fr',
            phone: '+33612345678',
        }),
        billingAddress: PostalAddress.create({
            line1: '1 rue des Lilas',
            postalCode: '29000',
            city: 'Quimper',
        }),
        lines: [
            OrderLine.create({
                productId: 'a3bb189e-8bf9-4888-9912-ace4e6543002',
                productName: 'Farine',
                unitPrice: 2.5,
                vatRate: 5.5,
                quantity: 2,
            }),
        ],
        orderedAt: new Date(`2026-11-${10 + sequence}T10:00:00Z`),
        estimatedPickupDate: new Date(`2026-11-${12 + sequence}T00:00:00Z`),
    });

/** The admin routes only read: the other methods are never called. */
class InMemoryOrderRepository extends OrderRepository {
    readonly orders: Order[] = [];

    async findAll(statuses?: readonly OrderStatus[]): Promise<Order[]> {
        return this.orders.filter((order) => !statuses || statuses.includes(order.status)).reverse();
    }

    async findById(id: string): Promise<Order | null> {
        return this.orders.find((order) => order.id === id) ?? null;
    }

    save = jest.fn();
    findByCustomerId = jest.fn();
    findOrderableProducts = jest.fn();
    findCustomerContact = jest.fn();
}

describe('AdminOrderController (HTTP)', () => {
    let app: INestApplication;
    let repository: InMemoryOrderRepository;
    let baseUrl: string;
    let adminCookie: string;
    let customerCookie: string;

    // AdminGuard relit le rôle via ce use case : on le simule plutôt que de monter le contexte auth.
    const getCurrentUser = {
        execute: jest.fn(async (userId: string) => ({
            id: userId,
            role: userId === ADMIN_ID ? UserRole.ADMIN : UserRole.CUSTOMER,
        })),
    };

    const getAs = async (cookie: string | null, path: string) => {
        const response = await fetch(`${baseUrl}/admin/orders${path}`, {
            headers: { ...(cookie && { cookie }) },
        });
        const text = await response.text();
        return { status: response.status, body: text ? JSON.parse(text) : undefined };
    };
    const get = (path: string) => getAs(adminCookie, path);

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [JwtModule.register({ secret: 'test-secret' })],
            controllers: [AdminOrderController],
            providers: [
                JwtCookieAuthGuard,
                JwtCookieStrategy,
                AdminGuard,
                { provide: GetCurrentUserUseCase, useValue: getCurrentUser },
                { provide: ConfigService, useValue: { getOrThrow: () => 'test-secret' } },
                ListAllOrdersUseCase,
                GetOrderByIdUseCase,
                { provide: OrderRepository, useClass: InMemoryOrderRepository },
                { provide: APP_PIPE, useClass: ZodValidationPipe },
            ],
        }).compile();

        app = moduleRef.createNestApplication();
        app.use(cookieParser());
        await app.listen(0);
        baseUrl = await app.getUrl();
        repository = moduleRef.get(OrderRepository);

        const jwt = moduleRef.get(JwtService);
        adminCookie = `${ACCESS_TOKEN_COOKIE}=${await jwt.signAsync({ sub: ADMIN_ID })}`;
        customerCookie = `${ACCESS_TOKEN_COOKIE}=${await jwt.signAsync({ sub: CUSTOMER_ID })}`;
    });

    beforeEach(() => {
        repository.orders.length = 0;
        repository.orders.push(
            orderOf(CUSTOMER_ORDER_ID, 1, CUSTOMER_ID, 'PENDING'),
            orderOf(GUEST_ORDER_ID, 2, null, 'READY'),
        );
    });

    afterAll(async () => {
        await app.close();
    });

    describe('accès', () => {
        const paths = ['', `/${CUSTOMER_ORDER_ID}`];

        it.each(paths)('GET /admin/orders%s renvoie 401 sans session', async (path) => {
            expect((await getAs(null, path)).status).toBe(401);
        });

        it.each(paths)('GET /admin/orders%s renvoie 403 pour un client', async (path) => {
            expect((await getAs(customerCookie, path)).status).toBe(403);
        });
    });

    describe('GET /admin/orders', () => {
        it('liste toutes les commandes, invités compris, de la plus récente à la plus ancienne', async () => {
            const { status, body } = await get('');

            expect(status).toBe(200);
            expect(body.map(({ id }: { id: string }) => id)).toEqual([GUEST_ORDER_ID, CUSTOMER_ORDER_ID]);
            expect(body[1]).toMatchObject({
                number: '2026-11-1',
                status: 'PENDING',
                contact: { email: 'marie@example.fr' },
                items: [{ productName: 'Farine', quantity: 2 }],
            });
        });

        it('filtre sur ?status=READY', async () => {
            const { status, body } = await get('?status=READY');

            expect(status).toBe(200);
            expect(body.map(({ id }: { id: string }) => id)).toEqual([GUEST_ORDER_ID]);
        });

        it('renvoie 400 pour un statut inconnu', async () => {
            expect((await get('?status=INCONNU')).status).toBe(400);
        });
    });

    describe('GET /admin/orders/:id', () => {
        it("renvoie la commande d'un invité", async () => {
            const { status, body } = await get(`/${GUEST_ORDER_ID}`);

            expect(status).toBe(200);
            expect(body).toMatchObject({ id: GUEST_ORDER_ID, number: '2026-11-2', status: 'READY' });
        });

        it("renvoie 404 si la commande n'existe pas", async () => {
            expect((await get(`/${UNKNOWN_ID}`)).status).toBe(404);
        });

        it("renvoie 400 si l'id n'est pas un UUID", async () => {
            expect((await get('/abc')).status).toBe(400);
        });
    });
});

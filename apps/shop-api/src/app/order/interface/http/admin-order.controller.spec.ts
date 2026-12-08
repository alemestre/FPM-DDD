import { GetCurrentUserUseCase } from '../../../auth/application/use-cases/get-current-user.use-case';
import { PostalAddress } from '../../../shared/domain/value-objects/postal-address.value-object';
import { JwtCookieAuthGuard } from '../../../auth/interface/http/guards/jwt-cookie-auth.guard';
import { JwtCookieStrategy } from '../../../auth/interface/http/strategies/jwt-cookie.strategy';
import { ListAllOrdersUseCase } from '../../application/use-cases/list-all-orders.use-case';
import { GetOrderByIdUseCase } from '../../application/use-cases/get-order-by-id.use-case';
import { ConfirmOrderUseCase } from '../../application/use-cases/confirm-order.use-case';
import { MarkOrderReadyUseCase } from '../../application/use-cases/mark-order-ready.use-case';
import { MarkOrderPickedUpUseCase } from '../../application/use-cases/mark-order-picked-up.use-case';
import { CancelOrderUseCase } from '../../application/use-cases/cancel-order.use-case';
import { AdjustOrderLineUseCase } from '../../application/use-cases/adjust-order-line.use-case';
import { DomainValidationErrorFilter } from '../../../shared/interface/http/domain-validation-error.filter';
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
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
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
const FLOUR_ID = 'a3bb189e-8bf9-4888-9912-ace4e6543002';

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
            phone: '+33612345678'
        }),
        billingAddress: PostalAddress.create({
            line1: '1 rue des Lilas',
            postalCode: '29000',
            city: 'Quimper'
        }),
        lines: [
            OrderLine.create({
                productId: FLOUR_ID,
                productName: 'Farine',
                unitPrice: 2.5,
                vatRate: 5.5,
                quantity: 2
            })
        ],
        orderedAt: new Date(`2026-11-${10 + sequence}T10:00:00Z`),
        estimatedPickupDate: new Date(`2026-11-${12 + sequence}T00:00:00Z`)
    });

/** The admin routes read and update orders: the other methods are never called. */
class InMemoryOrderRepository extends OrderRepository {
    readonly orders: Order[] = [];

    async findAll(statuses?: readonly OrderStatus[]): Promise<Order[]> {
        return this.orders
            .filter((order) => !statuses || statuses.includes(order.status))
            .reverse();
    }

    async findById(id: string): Promise<Order | null> {
        return this.orders.find((order) => order.id === id) ?? null;
    }

    update = jest.fn(async () => undefined);
    save = jest.fn();
    findByCustomerId = jest.fn();
    findOrderableProducts = jest.fn();
    findCustomerContact = jest.fn();
    findAdministratorRecipients = jest.fn();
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
            role: userId === ADMIN_ID ? UserRole.ADMIN : UserRole.CUSTOMER
        }))
    };

    const requestAs = async (
        cookie: string | null,
        method: string,
        path: string,
        body?: unknown
    ) => {
        const response = await fetch(`${baseUrl}/admin/orders${path}`, {
            method,
            headers: { 'content-type': 'application/json', ...(cookie && { cookie }) },
            ...(body !== undefined && { body: JSON.stringify(body) })
        });
        const text = await response.text();
        return { status: response.status, body: text ? JSON.parse(text) : undefined };
    };
    const getAs = (cookie: string | null, path: string) => requestAs(cookie, 'GET', path);
    const get = (path: string) => getAs(adminCookie, path);
    const request = (method: string, path: string, body?: unknown) =>
        requestAs(adminCookie, method, path, body);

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
                ConfirmOrderUseCase,
                MarkOrderReadyUseCase,
                MarkOrderPickedUpUseCase,
                CancelOrderUseCase,
                AdjustOrderLineUseCase,
                { provide: OrderRepository, useClass: InMemoryOrderRepository },
                { provide: APP_PIPE, useClass: ZodValidationPipe },
                { provide: APP_FILTER, useClass: DomainValidationErrorFilter }
            ]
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
        repository.update.mockClear();
        repository.orders.length = 0;
        repository.orders.push(
            orderOf(CUSTOMER_ORDER_ID, 1, CUSTOMER_ID, 'PENDING'),
            orderOf(GUEST_ORDER_ID, 2, null, 'READY')
        );
    });

    afterAll(async () => {
        await app.close();
    });

    describe('accès', () => {
        const routes: [string, string][] = [
            ['GET', ''],
            ['GET', `/${CUSTOMER_ORDER_ID}`],
            ['POST', `/${CUSTOMER_ORDER_ID}/confirm`],
            ['POST', `/${CUSTOMER_ORDER_ID}/ready`],
            ['POST', `/${CUSTOMER_ORDER_ID}/pickup`],
            ['POST', `/${CUSTOMER_ORDER_ID}/cancel`],
            ['PATCH', `/${CUSTOMER_ORDER_ID}/lines/${FLOUR_ID}`]
        ];

        it.each(routes)('%s /admin/orders%s renvoie 401 sans session', async (method, path) => {
            expect((await requestAs(null, method, path)).status).toBe(401);
        });

        it.each(routes)('%s /admin/orders%s renvoie 403 pour un client', async (method, path) => {
            expect((await requestAs(customerCookie, method, path)).status).toBe(403);
            expect(repository.update).not.toHaveBeenCalled();
        });
    });

    describe('GET /admin/orders', () => {
        it('liste toutes les commandes, invités compris, de la plus récente à la plus ancienne', async () => {
            const { status, body } = await get('');

            expect(status).toBe(200);
            expect(body.map(({ id }: { id: string }) => id)).toEqual([
                GUEST_ORDER_ID,
                CUSTOMER_ORDER_ID
            ]);
            expect(body[1]).toMatchObject({
                number: '2026-11-1',
                status: 'PENDING',
                contact: { email: 'marie@example.fr' },
                items: [{ productName: 'Farine', quantity: 2 }]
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
            expect(body).toMatchObject({
                id: GUEST_ORDER_ID,
                number: '2026-11-2',
                status: 'READY'
            });
        });

        it("renvoie 404 si la commande n'existe pas", async () => {
            expect((await get(`/${UNKNOWN_ID}`)).status).toBe(404);
        });

        it("renvoie 400 si l'id n'est pas un UUID", async () => {
            expect((await get('/abc')).status).toBe(400);
        });
    });

    describe('cycle de vie', () => {
        it.each([
            ['confirm', CUSTOMER_ORDER_ID, 'PREPARING'],
            ['cancel', GUEST_ORDER_ID, 'CANCELLED'],
            ['pickup', GUEST_ORDER_ID, 'COMPLETED']
        ])(
            "POST /:id/%s fait avancer la commande, l'enregistre et la renvoie (200)",
            async (action, id, status) => {
                const { status: httpStatus, body } = await request('POST', `/${id}/${action}`);

                expect(httpStatus).toBe(200);
                expect(body).toMatchObject({ id, status });
                expect(repository.update).toHaveBeenCalledWith(expect.objectContaining({ id }));
            }
        );

        it('POST /:id/ready passe une commande en préparation à prête', async () => {
            await request('POST', `/${CUSTOMER_ORDER_ID}/confirm`);

            expect((await request('POST', `/${CUSTOMER_ORDER_ID}/ready`)).body).toMatchObject({
                status: 'READY'
            });
        });

        it("renvoie 409 quand l'action ne correspond pas au statut, sans rien enregistrer", async () => {
            const { status, body } = await request('POST', `/${GUEST_ORDER_ID}/confirm`);

            expect(status).toBe(409);
            expect(body.message).toBe(
                'Impossible de valider la commande : la commande est au statut READY'
            );
            expect(repository.update).not.toHaveBeenCalled();
        });

        it.each(['confirm', 'ready', 'pickup', 'cancel'])(
            "POST /:id/%s renvoie 404 si la commande n'existe pas",
            async (action) => {
                expect((await request('POST', `/${UNKNOWN_ID}/${action}`)).status).toBe(404);
            }
        );

        it("renvoie 400 si l'id n'est pas un UUID", async () => {
            expect((await request('POST', '/abc/confirm')).status).toBe(400);
        });
    });

    describe('PATCH /admin/orders/:id/lines/:productId', () => {
        const path = `/${CUSTOMER_ORDER_ID}/lines/${FLOUR_ID}`;

        it('ajuste la quantité confirmée et renvoie la commande modifiée', async () => {
            const { status, body } = await request('PATCH', path, { confirmedQuantity: 1 });

            expect(status).toBe(200);
            expect(body).toMatchObject({
                isModified: true,
                items: [{ productId: FLOUR_ID, quantity: 2, confirmedQuantity: 1 }]
            });
            expect(repository.update).toHaveBeenCalledTimes(1);
        });

        it.each([
            ['une quantité négative', { confirmedQuantity: -1 }],
            ['une quantité décimale', { confirmedQuantity: 1.5 }],
            ['une quantité manquante', {}]
        ])('renvoie 400 pour %s', async (_case, body) => {
            expect((await request('PATCH', path, body)).status).toBe(400);
        });

        it('renvoie 400 pour une quantité supérieure à celle commandée (règle du domaine)', async () => {
            expect((await request('PATCH', path, { confirmedQuantity: 3 })).status).toBe(400);
            expect(repository.update).not.toHaveBeenCalled();
        });

        it('renvoie 400 si le produit ne fait pas partie de la commande', async () => {
            const { status } = await request('PATCH', `/${CUSTOMER_ORDER_ID}/lines/${UNKNOWN_ID}`, {
                confirmedQuantity: 1
            });

            expect(status).toBe(400);
        });

        it('renvoie 409 pour une commande déjà prête', async () => {
            const { status } = await request('PATCH', `/${GUEST_ORDER_ID}/lines/${FLOUR_ID}`, {
                confirmedQuantity: 1
            });

            expect(status).toBe(409);
        });
    });
});

import { DomainValidationErrorFilter } from '../../../shared/interface/http/domain-validation-error.filter';
import { WithdrawProductStockUseCase } from '../../application/use-cases/withdraw-product-stock.use-case';
import { JwtCookieAuthGuard } from '../../../auth/interface/http/guards/jwt-cookie-auth.guard';
import { JwtCookieStrategy } from '../../../auth/interface/http/strategies/jwt-cookie.strategy';
import { GetCurrentUserUseCase } from '../../../auth/application/use-cases/get-current-user.use-case';
import { RestockProductUseCase } from '../../application/use-cases/restock-product.use-case';
import { CreateProductUseCase } from '../../application/use-cases/create-product.use-case';
import { UpdateProductUseCase } from '../../application/use-cases/update-product.use-case';
import { ListProductsUseCase } from '../../application/use-cases/list-products.use-case';
import { GetProductUseCase } from '../../application/use-cases/get-product.use-case';
import { AdminGuard } from '../../../auth/interface/http/guards/admin.guard';
import { ACCESS_TOKEN_COOKIE } from '../../../auth/interface/http/auth.constants';
import {
    InMemoryProductRepository,
    MISSING_PRODUCER_ID,
    PRODUCER,
    PRODUCER_ID
} from '../../testing/in-memory-product.repository';
import { ProductRepository } from '../../domain/product.repository';
import { AdminProductController } from './admin-product.controller';
import { Product } from '../../domain/product.entity';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ZodValidationPipe } from 'nestjs-zod';
import { Test } from '@nestjs/testing';
import { UserRole } from '@fpm/tools';
import cookieParser from 'cookie-parser';

// @nestjs/config est publié en ESM, que ts-jest ne charge pas : seul le jeton ConfigService est utile ici.
jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

jest.mock('uuid', () => ({
    v4: jest.fn(() => '12345678-1234-4123-8123-123456789abc'),
    validate: jest.fn((value: string) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
    )
}));

const IMAGE = 'https://example.com/images/produit.jpg';
const NEW_ID = '12345678-1234-4123-8123-123456789abc';
const PRODUCT_ID = 'e3bb189e-8bf9-4888-9912-ace4e6543002';
const OTHER_PRODUCT_ID = 'd3bb189e-8bf9-4888-9912-ace4e6543002';
const CATEGORY_A = 'b3bb189e-8bf9-4888-9912-ace4e6543002';
const ADMIN_ID = '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a';
const CUSTOMER_ID = '3f0c9a52-8a6e-4c1b-9d57-2b1e7f4a6c10';

describe('AdminProductController (HTTP)', () => {
    let app: INestApplication;
    let repository: InMemoryProductRepository;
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
        const response = await fetch(`${baseUrl}/admin/products${path}`, {
            method,
            headers: { 'content-type': 'application/json', ...(cookie && { cookie }) },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
        const text = await response.text();
        return { status: response.status, body: text ? JSON.parse(text) : undefined };
    };
    const request = (method: string, path: string, body?: unknown) =>
        requestAs(adminCookie, method, path, body);

    const seedProduct = () =>
        repository.products.set(
            PRODUCT_ID,
            Product.reconstitute(
                PRODUCT_ID,
                'Pommes Golden',
                3.5,
                5.5,
                20,
                5,
                PRODUCER_ID,
                CATEGORY_A,
                IMAGE,
                'KG'
            )
        );

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [JwtModule.register({ secret: 'test-secret' })],
            controllers: [AdminProductController],
            providers: [
                JwtCookieAuthGuard,
                JwtCookieStrategy,
                AdminGuard,
                { provide: GetCurrentUserUseCase, useValue: getCurrentUser },
                { provide: ConfigService, useValue: { getOrThrow: () => 'test-secret' } },
                CreateProductUseCase,
                ListProductsUseCase,
                GetProductUseCase,
                UpdateProductUseCase,
                RestockProductUseCase,
                WithdrawProductStockUseCase,
                { provide: ProductRepository, useClass: InMemoryProductRepository },
                { provide: APP_PIPE, useClass: ZodValidationPipe },
                { provide: APP_FILTER, useClass: DomainValidationErrorFilter }
            ]
        }).compile();

        app = moduleRef.createNestApplication();
        app.use(cookieParser());
        await app.listen(0);
        baseUrl = await app.getUrl();
        repository = moduleRef.get(ProductRepository);

        const jwt = moduleRef.get(JwtService);
        adminCookie = `${ACCESS_TOKEN_COOKIE}=${await jwt.signAsync({ sub: ADMIN_ID })}`;
        customerCookie = `${ACCESS_TOKEN_COOKIE}=${await jwt.signAsync({ sub: CUSTOMER_ID })}`;
    });

    beforeEach(() => repository.products.clear());

    afterAll(async () => {
        await app.close();
    });

    // Création, modification et lectures renvoient le producteur à la place de son id.
    const expectedProduct = {
        id: PRODUCT_ID,
        name: 'Pommes Golden',
        price: 3.5,
        vatRate: 5.5,
        stock: 20,
        minStock: 5,
        producer: PRODUCER,
        categoryId: CATEGORY_A,
        image: IMAGE,
        unit: 'KG',
        content: null,
        referencePrice: { amount: 3.5, unit: 'kg' },
        isAvailable: true
    };

    describe('accès', () => {
        // Toujours 3 colonnes : avec moins, Jest passerait `done` en dernier argument et attendrait son appel.
        const routes: [string, string, unknown][] = [
            ['GET', '', undefined],
            ['GET', `/${PRODUCT_ID}`, undefined],
            ['POST', '', { name: 'Poires' }],
            ['PATCH', `/${PRODUCT_ID}`, { price: 4 }],
            ['POST', `/${PRODUCT_ID}/restock`, { quantity: 5 }],
            ['POST', `/${PRODUCT_ID}/withdraw`, { quantity: 5 }]
        ];

        it.each(routes)('%s %s renvoie 401 sans session', async (method, path, body) => {
            seedProduct();

            expect((await requestAs(null, method, path, body)).status).toBe(401);
            expect(repository.products.get(PRODUCT_ID)?.price).toBe(3.5);
            expect(repository.products.get(PRODUCT_ID)?.stock).toBe(20);
        });

        it.each(routes)('%s %s renvoie 403 pour un client', async (method, path, body) => {
            seedProduct();

            expect((await requestAs(customerCookie, method, path, body)).status).toBe(403);
            expect(repository.products.get(PRODUCT_ID)?.price).toBe(3.5);
            expect(repository.products.get(PRODUCT_ID)?.stock).toBe(20);
        });
    });

    describe('GET /admin/products', () => {
        it('liste tous les produits, disponibles ou non', async () => {
            seedProduct();
            repository.products.set(
                OTHER_PRODUCT_ID,
                Product.reconstitute(
                    OTHER_PRODUCT_ID,
                    'Carottes',
                    2,
                    5.5,
                    10,
                    1,
                    PRODUCER_ID,
                    CATEGORY_A,
                    IMAGE,
                    'KG',
                    null,
                    false
                )
            );

            const { status, body } = await request('GET', '');

            expect(status).toBe(200);
            expect(body.map((product: { id: string }) => product.id).sort()).toEqual(
                [PRODUCT_ID, OTHER_PRODUCT_ID].sort()
            );
        });

        it('renvoie un produit par id, avec son producteur', async () => {
            seedProduct();

            const { status, body } = await request('GET', `/${PRODUCT_ID}`);

            expect(status).toBe(200);
            expect(body).toEqual(expectedProduct);
        });
    });

    describe('POST /admin/products', () => {
        const payload = {
            name: 'Pommes Golden',
            price: 3.5,
            vatRate: 5.5,
            stock: 20,
            minStock: 5,
            producerId: PRODUCER_ID,
            categoryId: CATEGORY_A,
            image: IMAGE,
            unit: 'KG'
        };

        it('crée le produit et renvoie sa représentation avec son producteur (201)', async () => {
            const { status, body } = await request('POST', '', payload);

            expect(status).toBe(201);
            expect(body).toEqual({ ...expectedProduct, id: NEW_ID });
            expect(repository.products.has(NEW_ID)).toBe(true);
        });

        it("crée le produit en KG quand l'unité est omise", async () => {
            // `undefined` is dropped by JSON serialization, so the body has no unit.
            const { status, body } = await request('POST', '', { ...payload, unit: undefined });

            expect(status).toBe(201);
            expect(body).toEqual({ ...expectedProduct, id: NEW_ID, unit: 'KG' });
        });

        it('crée une bouteille avec son contenu et son prix au litre', async () => {
            const content = { itemCount: 1, itemSize: { amount: 0.75, unit: 'l' } };
            const { status, body } = await request('POST', '', {
                ...payload,
                price: 9,
                unit: 'BOUTEILLE',
                content
            });

            expect(status).toBe(201);
            expect(body).toEqual({
                ...expectedProduct,
                id: NEW_ID,
                price: 9,
                unit: 'BOUTEILLE',
                content,
                referencePrice: { amount: 12, unit: 'l' }
            });
        });

        it('crée un lot de 4 pots, et une douzaine dont la mesure est omise', async () => {
            const lot = await request('POST', '', {
                ...payload,
                price: 3,
                unit: 'LOT',
                content: { itemCount: 4, itemSize: { amount: 125, unit: 'g' } }
            });
            expect(lot.status).toBe(201);
            expect(lot.body).toMatchObject({
                unit: 'LOT',
                referencePrice: { amount: 6, unit: 'kg' }
            });

            const dozen = await request('POST', '', {
                ...payload,
                unit: 'DOUZAINE',
                content: { itemCount: 12 }
            });
            expect(dozen.status).toBe(201);
            expect(dozen.body).toMatchObject({
                unit: 'DOUZAINE',
                content: { itemCount: 12, itemSize: null },
                referencePrice: null
            });
        });

        it.each(['LOT', 'BOUTEILLE'])(
            'renvoie 400 pour un produit vendu en %s sans contenu',
            async (unit) => {
                const { status } = await request('POST', '', { ...payload, unit });

                expect(status).toBe(400);
                expect(repository.products.size).toBe(0);
            }
        );

        it('renvoie 400 pour un contenu sur un produit vendu au kilo', async () => {
            const { status } = await request('POST', '', {
                ...payload,
                content: { itemCount: 1, itemSize: { amount: 500, unit: 'g' } }
            });

            expect(status).toBe(400);
            expect(repository.products.size).toBe(0);
        });

        it("renvoie 400 pour l'ancien format de quantité", async () => {
            const { status } = await request('POST', '', {
                ...payload,
                unit: 'LOT',
                contentQuantity: 500,
                quantityUnit: 'g'
            });

            expect(status).toBe(400);
            expect(repository.products.size).toBe(0);
        });

        it("renvoie 400 si l'unité de mesure est inconnue", async () => {
            const { status } = await request('POST', '', {
                ...payload,
                unit: 'LOT',
                content: { itemCount: 1, itemSize: { amount: 1, unit: 'cl' } }
            });

            expect(status).toBe(400);
            expect(repository.products.size).toBe(0);
        });

        it("renvoie 400 si l'unité est inconnue", async () => {
            const { status } = await request('POST', '', { ...payload, unit: 'GRAMME' });

            expect(status).toBe(400);
            expect(repository.products.size).toBe(0);
        });

        it('renvoie 400 si le corps est invalide', async () => {
            const { status } = await request('POST', '', { ...payload, price: 'cher' });

            expect(status).toBe(400);
            expect(repository.products.size).toBe(0);
        });

        it('renvoie 400 si le stock est inférieur au stock minimum', async () => {
            const { status, body } = await request('POST', '', { ...payload, stock: 4 });

            expect(status).toBe(400);
            expect(body.message).toBe(
                'Le stock (4) ne peut pas être inférieur au stock minimum (5)'
            );
        });

        it("renvoie 400 si le producteur n'existe pas", async () => {
            const { status, body } = await request('POST', '', {
                ...payload,
                producerId: MISSING_PRODUCER_ID
            });

            expect(status).toBe(400);
            expect(body.message).toBe("Le producteur ou la catégorie du produit n'existe pas");
        });
    });

    describe('PATCH /admin/products/:id', () => {
        it('met à jour les champs fournis', async () => {
            seedProduct();

            const { status, body } = await request('PATCH', `/${PRODUCT_ID}`, {
                price: 4,
                minStock: 10
            });

            expect(status).toBe(200);
            expect(body).toEqual({
                ...expectedProduct,
                price: 4,
                minStock: 10,
                referencePrice: { amount: 4, unit: 'kg' }
            });
        });

        it("renvoie 400 si l'image n'est pas une URL", async () => {
            seedProduct();

            expect((await request('PATCH', `/${PRODUCT_ID}`, { image: 'gala.jpg' })).status).toBe(
                400
            );
        });

        it('passe un produit à la pièce avec un poids indicatif, puis retire le contenu', async () => {
            seedProduct();
            const content = { itemCount: 1, itemSize: { amount: 800, unit: 'g' } };

            const set = await request('PATCH', `/${PRODUCT_ID}`, { unit: 'PIECE', content });
            expect(set.body).toEqual({
                ...expectedProduct,
                unit: 'PIECE',
                content,
                referencePrice: { amount: 4.38, unit: 'kg' }
            });

            const cleared = await request('PATCH', `/${PRODUCT_ID}`, { content: null });
            expect(cleared.status).toBe(200);
            expect(cleared.body).toEqual({
                ...expectedProduct,
                unit: 'PIECE',
                referencePrice: null
            });
        });

        it('passe un produit en BOUTEILLE avec son contenu (200), refuse sans contenu (400)', async () => {
            seedProduct();

            const refused = await request('PATCH', `/${PRODUCT_ID}`, { unit: 'BOUTEILLE' });
            expect(refused.status).toBe(400);

            const content = { itemCount: 1, itemSize: { amount: 750, unit: 'ml' } };
            const { status, body } = await request('PATCH', `/${PRODUCT_ID}`, {
                unit: 'BOUTEILLE',
                content
            });
            expect(status).toBe(200);
            expect(body).toEqual({
                ...expectedProduct,
                unit: 'BOUTEILLE',
                content,
                referencePrice: { amount: 4.67, unit: 'l' }
            });
        });

        it('refuse une modification directe du stock (400)', async () => {
            seedProduct();

            const { status } = await request('PATCH', `/${PRODUCT_ID}`, { stock: 0 });

            expect(status).toBe(400);
            expect(repository.products.get(PRODUCT_ID)?.stock).toBe(20);
        });
    });

    describe('mouvements de stock', () => {
        it('POST /:id/restock augmente le stock (200)', async () => {
            seedProduct();

            const { status, body } = await request('POST', `/${PRODUCT_ID}/restock`, {
                quantity: 5
            });

            expect(status).toBe(200);
            expect(body.stock).toBe(25);
        });

        it('POST /:id/withdraw diminue le stock (200)', async () => {
            seedProduct();

            const { status, body } = await request('POST', `/${PRODUCT_ID}/withdraw`, {
                quantity: 15
            });

            expect(status).toBe(200);
            expect(body.stock).toBe(5);
        });

        it('POST /:id/withdraw renvoie 400 si le stock passerait sous le minimum', async () => {
            seedProduct();

            const { status } = await request('POST', `/${PRODUCT_ID}/withdraw`, { quantity: 16 });

            expect(status).toBe(400);
            expect(repository.products.get(PRODUCT_ID)?.stock).toBe(20);
        });
    });

    it("n'expose pas de DELETE : un produit est rendu indisponible, jamais supprimé", async () => {
        seedProduct();

        expect((await request('DELETE', `/${PRODUCT_ID}`)).status).toBe(404);
        expect(repository.products.has(PRODUCT_ID)).toBe(true);
    });
});

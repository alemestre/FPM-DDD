import { DomainValidationErrorFilter } from '../../../shared/interface/http/domain-validation-error.filter';
import { ListProductsUseCase } from '../../application/use-cases/list-products.use-case';
import { GetProductUseCase } from '../../application/use-cases/get-product.use-case';
import {
    InMemoryProductRepository,
    PRODUCER,
    PRODUCER_ID
} from '../../testing/in-memory-product.repository';
import { ProductRepository } from '../../domain/product.repository';
import { Product } from '../../domain/product.entity';
import { ProductController } from './product.controller';
import type { INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ZodValidationPipe } from 'nestjs-zod';
import { Test } from '@nestjs/testing';

const IMAGE = 'https://example.com/images/produit.jpg';

jest.mock('uuid', () => ({
    v4: jest.fn(() => '12345678-1234-4123-8123-123456789abc'),
    validate: jest.fn((value: string) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
    )
}));

const PRODUCT_ID = 'e3bb189e-8bf9-4888-9912-ace4e6543002';
const CATEGORY_A = 'b3bb189e-8bf9-4888-9912-ace4e6543002';
const CATEGORY_B = 'c3bb189e-8bf9-4888-9912-ace4e6543002';
const OTHER_PRODUCT_ID = 'd3bb189e-8bf9-4888-9912-ace4e6543002';

describe('ProductController (HTTP)', () => {
    let app: INestApplication;
    let repository: InMemoryProductRepository;
    let baseUrl: string;

    const request = async (method: string, path: string, body?: unknown) => {
        const response = await fetch(`${baseUrl}/products${path}`, {
            method,
            headers: { 'content-type': 'application/json' },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
        const text = await response.text();
        return { status: response.status, body: text ? JSON.parse(text) : undefined };
    };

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
            controllers: [ProductController],
            providers: [
                ListProductsUseCase,
                GetProductUseCase,
                { provide: ProductRepository, useClass: InMemoryProductRepository },
                { provide: APP_PIPE, useClass: ZodValidationPipe },
                { provide: APP_FILTER, useClass: DomainValidationErrorFilter }
            ]
        }).compile();

        app = moduleRef.createNestApplication();
        await app.listen(0);
        baseUrl = await app.getUrl();
        repository = moduleRef.get(ProductRepository);
    });

    beforeEach(() => repository.products.clear());

    afterAll(async () => {
        await app.close();
    });

    // Les lectures renvoient le producteur à la place de son id.
    const expectedReadProduct = {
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

    describe('GET', () => {
        it('liste les produits', async () => {
            seedProduct();

            const { status, body } = await request('GET', '');

            expect(status).toBe(200);
            expect(body).toEqual([expectedReadProduct]);
            expect(body[0]).not.toHaveProperty('producerId');
        });

        it('filtre les produits par catégorie avec ?categoryId', async () => {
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
                    CATEGORY_B,
                    IMAGE,
                    'KG'
                )
            );

            const { status, body } = await request('GET', `?categoryId=${CATEGORY_A}`);

            expect(status).toBe(200);
            expect(body).toEqual([expectedReadProduct]);
        });

        it("renvoie une liste vide si la catégorie n'a aucun produit", async () => {
            seedProduct();

            const { status, body } = await request('GET', `?categoryId=${CATEGORY_B}`);

            expect(status).toBe(200);
            expect(body).toEqual([]);
        });

        it("renvoie 400 si categoryId n'est pas un UUID", async () => {
            expect((await request('GET', '?categoryId=abc')).status).toBe(400);
        });

        describe('?isAvailable', () => {
            const seedUnavailableProduct = () =>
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

            it('ne renvoie que les produits disponibles avec ?isAvailable=true', async () => {
                seedProduct();
                seedUnavailableProduct();

                const { status, body } = await request('GET', '?isAvailable=true');

                expect(status).toBe(200);
                expect(body).toEqual([expectedReadProduct]);
            });

            it('ne renvoie que les produits indisponibles avec ?isAvailable=false', async () => {
                seedProduct();
                seedUnavailableProduct();

                const { status, body } = await request('GET', '?isAvailable=false');

                expect(status).toBe(200);
                expect(body).toHaveLength(1);
                expect(body[0]).toMatchObject({ id: OTHER_PRODUCT_ID, isAvailable: false });
            });

            it('combine le filtre avec ?categoryId', async () => {
                seedProduct();
                seedUnavailableProduct();

                const { status, body } = await request(
                    'GET',
                    `?categoryId=${CATEGORY_A}&isAvailable=true`
                );

                expect(status).toBe(200);
                expect(body).toEqual([expectedReadProduct]);
            });

            it("renvoie 400 si isAvailable n'est pas un booléen", async () => {
                expect((await request('GET', '?isAvailable=abc')).status).toBe(400);
            });
        });

        describe('?productIds', () => {
            const seedOtherProduct = () =>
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

            it('ne renvoie que le produit demandé avec un seul id', async () => {
                seedProduct();
                seedOtherProduct();

                const { status, body } = await request('GET', `?productIds=${PRODUCT_ID}`);

                expect(status).toBe(200);
                expect(body).toEqual([expectedReadProduct]);
            });

            it('renvoie les produits demandés avec plusieurs ids, disponibles ou non', async () => {
                seedProduct();
                seedOtherProduct();

                const { status, body } = await request(
                    'GET',
                    `?productIds=${PRODUCT_ID}&productIds=${OTHER_PRODUCT_ID}`
                );

                expect(status).toBe(200);
                expect(body.map((product: { id: string }) => product.id).sort()).toEqual(
                    [PRODUCT_ID, OTHER_PRODUCT_ID].sort()
                );
            });

            it("renvoie 400 si un id n'est pas un UUID", async () => {
                expect((await request('GET', '?productIds=abc')).status).toBe(400);
            });
        });

        it('renvoie un produit par id', async () => {
            seedProduct();

            const { status, body } = await request('GET', `/${PRODUCT_ID}`);

            expect(status).toBe(200);
            expect(body).toEqual(expectedReadProduct);
        });

        it("renvoie 404 si le produit n'existe pas", async () => {
            expect((await request('GET', `/${PRODUCT_ID}`)).status).toBe(404);
        });

        it("renvoie 400 si l'id n'est pas un UUID", async () => {
            expect((await request('GET', '/abc')).status).toBe(400);
        });
    });

    describe("pas d'écriture publique : elle passe par /admin/products", () => {
        // Toujours 3 colonnes : avec moins, Jest passerait `done` en dernier argument et attendrait son appel.
        const routes: [string, string, unknown][] = [
            ['POST', '', { name: 'Poires' }],
            ['PATCH', `/${PRODUCT_ID}`, { price: 4 }],
            ['POST', `/${PRODUCT_ID}/restock`, { quantity: 5 }],
            ['POST', `/${PRODUCT_ID}/withdraw`, { quantity: 5 }],
            ['DELETE', `/${PRODUCT_ID}`, undefined]
        ];

        it.each(routes)('%s /products%s renvoie 404', async (method, path, body) => {
            seedProduct();

            expect((await request(method, path, body)).status).toBe(404);
            expect(repository.products.get(PRODUCT_ID)?.price).toBe(3.5);
            expect(repository.products.get(PRODUCT_ID)?.stock).toBe(20);
        });
    });
});

import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { AdminProductService } from './admin-product.service';
import { provideHttpClient } from '@angular/common/http';
import type { ProductRequestDto } from '@fpm/contracts';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

const URL = `${environment.apiUrl}/admin/products`;
const P1 = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const CAT_1 = 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f';
const PRODUCER_ID = 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f5a';

/** Produit conforme à `ProductWithProducerResponseSchema` : la réponse est validée. */
const product = (id = P1) => ({
    id,
    name: 'Farine de blé',
    price: 2.5,
    vatRate: 5.5,
    stock: 10,
    minStock: 1,
    categoryId: CAT_1,
    image: 'https://example.com/farine.jpg',
    unit: 'KG',
    content: null,
    referencePrice: { amount: 2.5, unit: 'kg' },
    isAvailable: true,
    producer: { id: PRODUCER_ID, name: 'Moulin des Lilas' },
});

const body: ProductRequestDto = {
    name: 'Farine de blé',
    price: 2.5,
    vatRate: 5.5,
    stock: 10,
    minStock: 1,
    producerId: PRODUCER_ID,
    categoryId: CAT_1,
    image: 'https://example.com/farine.jpg',
};

describe('AdminProductService', () => {
    let service: AdminProductService;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        service = TestBed.inject(AdminProductService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    const settle = () => TestBed.inject(ApplicationRef).whenStable();

    it('entitiesResource demande /admin/products avec la query, avec le cookie de session', async () => {
        const resource = TestBed.runInInjectionContext(() =>
            service.entitiesResource(signal({ categoryId: CAT_1 })),
        );
        TestBed.tick();

        const request = http.expectOne((req) => req.url === URL);
        expect(request.request.params.get('categoryId')).toBe(CAT_1);
        expect(request.request.withCredentials).toBe(true);
        request.flush({ success: true, data: [product()] });
        await settle();

        expect(resource.value()).toEqual([product()]);
    });

    it('entityResourceById demande /admin/products/:id', async () => {
        const resource = TestBed.runInInjectionContext(() =>
            service.entityResourceById(signal(P1)),
        );
        TestBed.tick();

        http.expectOne(`${URL}/${P1}`).flush({ success: true, data: product() });
        await settle();

        expect(resource.value()).toEqual(product());
    });

    it('createEntity envoie le corps en POST et renvoie le produit validé', async () => {
        const created = firstValueFrom(service.createEntity(body));

        const request = http.expectOne(URL);
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual(body);
        expect(request.request.withCredentials).toBe(true);
        request.flush({ success: true, data: product() }, { status: 201, statusText: 'Created' });

        await expect(created).resolves.toEqual(product());
    });

    it('createEntity rejette une réponse sans producteur (ProductResponseDto)', async () => {
        const { producer, ...withoutProducer } = product();
        const created = firstValueFrom(service.createEntity(body));

        http.expectOne(URL).flush({
            success: true,
            data: { ...withoutProducer, producerId: producer.id },
        });

        await expect(created).rejects.toThrow();
    });

    it('updateEntity envoie le corps en PATCH sur /admin/products/:id', async () => {
        const updated = firstValueFrom(service.updateEntity(P1, { ...body, price: 3 }));

        const request = http.expectOne(`${URL}/${P1}`);
        expect(request.request.method).toBe('PATCH');
        expect(request.request.body).toEqual({ ...body, price: 3 });
        request.flush({ success: true, data: { ...product(), price: 3 } });

        await expect(updated).resolves.toEqual({ ...product(), price: 3 });
    });
});

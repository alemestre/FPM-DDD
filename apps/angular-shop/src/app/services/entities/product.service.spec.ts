import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ProductService } from './product.service';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

/** Produit conforme à `ProductWithProducerResponseSchema` : la réponse est validée. */
const product = (id: string, categoryId = 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f') => ({
    id,
    name: 'Farine de blé',
    price: 2.5,
    vatRate: 5.5,
    stock: 10,
    minStock: 1,
    categoryId,
    image: 'https://example.com/farine.jpg',
    unit: 'KG',
    content: null,
    referencePrice: { amount: 2.5, unit: 'kg' },
    isAvailable: true,
    producer: { id: 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f5a', name: 'Moulin des Lilas' }
});
const P1 = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const P2 = 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e';
const CAT_1 = 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f';
const CAT_2 = 'e2f3a4b5-c6d7-4e8f-9a0b-1c2d3e4f5a6b';

describe('ProductsService', () => {
    let service: ProductService;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()]
        });
        service = TestBed.inject(ProductService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    const settle = () => TestBed.inject(ApplicationRef).whenStable();

    it('availableProductsResource filtre /products sur isAvailable', async () => {
        const products = [product(P1)];

        const resource = TestBed.runInInjectionContext(() => service.availableProductsResource());
        TestBed.tick();
        const request = http.expectOne(
            (req) =>
                req.url === `${environment.apiUrl}/products` &&
                req.params.get('isAvailable') === 'true'
        );
        expect(request.request.method).toBe('GET');
        request.flush({ success: true, data: products });
        await settle();

        expect(resource.value()).toEqual(products);
    });

    it('availableProductsResource passe en erreur sur une réponse qui ne respecte pas le schéma', async () => {
        const resource = TestBed.runInInjectionContext(() => service.availableProductsResource());
        TestBed.tick();
        http.expectOne((req) => req.url === `${environment.apiUrl}/products`).flush({
            success: true,
            data: [{ id: P1 }]
        });
        await settle();

        expect(resource.status()).toBe('error');
    });

    it('activeProductsByCategoryResource ne demande que les produits disponibles', () => {
        TestBed.runInInjectionContext(() =>
            service.activeProductsByCategoryResource(signal(CAT_1))
        );
        TestBed.tick();

        const request = http.expectOne((req) => req.url === `${environment.apiUrl}/products`);
        expect(request.request.params.get('isAvailable')).toBe('true');
        expect(request.request.params.has('isActive')).toBe(false);
    });

    it('activeProductsByCategoryResource filtre /products par categoryId et recharge quand il change', async () => {
        const categoryId = signal(CAT_1);
        const products = [product(P1, CAT_1)];
        const byCategory =
            (id: string) => (req: { url: string; params: { get(name: string): string | null } }) =>
                req.url === `${environment.apiUrl}/products` && req.params.get('categoryId') === id;

        const resource = TestBed.runInInjectionContext(() =>
            service.activeProductsByCategoryResource(categoryId)
        );
        TestBed.tick();
        http.expectOne(byCategory(CAT_1)).flush({ success: true, data: products });
        await settle();
        expect(resource.value()).toEqual(products);

        categoryId.set(CAT_2);
        TestBed.tick();
        http.expectOne(byCategory(CAT_2));
    });

    it('productsByIds demande /products avec un productIds par id et renvoie les produits', async () => {
        const products = [product(P1), product(P2)];

        const result = firstValueFrom(service.productsByIds([P1, P2]));
        const request = http.expectOne((req) => req.url === `${environment.apiUrl}/products`);
        expect(request.request.method).toBe('GET');
        expect(request.request.params.getAll('productIds')).toEqual([P1, P2]);
        expect(request.request.params.has('isAvailable')).toBe(false);
        request.flush({ success: true, data: products });

        await expect(result).resolves.toEqual(products);
    });

    it("productsByIds n'appelle l'API qu'à l'abonnement", () => {
        const products$ = service.productsByIds([P1]);

        http.expectNone(`${environment.apiUrl}/products`);
        products$.subscribe();
        http.expectOne((req) => req.url === `${environment.apiUrl}/products`);
    });
});

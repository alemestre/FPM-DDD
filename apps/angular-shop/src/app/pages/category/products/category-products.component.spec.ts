import type { CategoryResponseDto, ProductWithProducerResponseDto } from '@fpm/contracts';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NotificationService } from '../../../services/notification.service';
import { environment } from '../../../../environments/environment';
import { CategoryProducts } from './category-products.component';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

const FRUITS: CategoryResponseDto = {
    id: 'c0000000-0000-4000-8000-000000000001',
    name: 'Fruits & Légumes',
    slug: 'fruits-legumes'
};
const VIANDES: CategoryResponseDto = {
    id: 'c0000000-0000-4000-8000-000000000002',
    name: 'Viandes',
    slug: 'viandes'
};
const VIDE: CategoryResponseDto = {
    id: 'c0000000-0000-4000-8000-000000000003',
    name: 'Vide',
    slug: 'vide'
};

const product = (id: string, categoryId: string): ProductWithProducerResponseDto => ({
    id,
    name: `Produit ${id}`,
    price: 2.5,
    vatRate: 5.5,
    stock: 10,
    minStock: 1,
    producer: { id: 'd0000000-0000-4000-8000-000000000001', name: 'Ferme des Lilas' },
    categoryId,
    unit: 'KG',
    content: null,
    referencePrice: { amount: 2.5, unit: 'kg' },
    isAvailable: true,
    image: 'https://example.com/produit.jpg'
});

describe('Products', () => {
    const productsByCategory: Record<string, ProductWithProducerResponseDto[]> = {
        'c0000000-0000-4000-8000-000000000001': [
            product('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001'),
            product('a0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001')
        ],
        'c0000000-0000-4000-8000-000000000002': [
            product('a0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002')
        ]
    };
    const notificationService = { showError: vi.fn() };
    let http: HttpTestingController;

    /** Répond à la requête des produits de `categoryId` avec les produits de cette catégorie. */
    const flushProducts = (categoryId: string) =>
        http
            .expectOne(
                (req) =>
                    req.url === `${environment.apiUrl}/products` &&
                    req.params.get('categoryId') === categoryId
            )
            .flush({ success: true, data: productsByCategory[categoryId] ?? [] });

    const createComponent = (category: CategoryResponseDto) => {
        TestBed.configureTestingModule({
            imports: [CategoryProducts],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: NotificationService, useValue: notificationService }
            ]
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(CategoryProducts);
        fixture.componentRef.setInput('category', category);
        fixture.detectChanges();
        return fixture;
    };

    beforeEach(() => notificationService.showError.mockClear());

    afterEach(() => http.verify());

    it('charge les produits de la catégorie reçue en input', async () => {
        const fixture = createComponent(FRUITS);
        const component = fixture.componentInstance;
        expect(component.isLoading()).toBe(true);

        flushProducts('c0000000-0000-4000-8000-000000000001');
        await fixture.whenStable();

        expect(component.products().map((p) => p.id)).toEqual([
            'a0000000-0000-4000-8000-000000000001',
            'a0000000-0000-4000-8000-000000000002'
        ]);
        expect(component.hasProducts()).toBe(true);
        expect(component.isLoading()).toBe(false);
    });

    it('recharge les produits quand la catégorie change', async () => {
        const fixture = createComponent(FRUITS);
        flushProducts('c0000000-0000-4000-8000-000000000001');
        await fixture.whenStable();

        fixture.componentRef.setInput('category', VIANDES);
        fixture.detectChanges();
        flushProducts('c0000000-0000-4000-8000-000000000002');
        await fixture.whenStable();

        expect(fixture.componentInstance.products().map((p) => p.id)).toEqual([
            'a0000000-0000-4000-8000-000000000003'
        ]);
    });

    it("n'a aucun produit si la catégorie est vide", async () => {
        const fixture = createComponent(VIDE);
        flushProducts('c0000000-0000-4000-8000-000000000003');
        await fixture.whenStable();

        expect(fixture.componentInstance.products()).toEqual([]);
        expect(fixture.componentInstance.hasProducts()).toBe(false);
    });

    it("affiche une erreur si l'API échoue", async () => {
        const fixture = createComponent(FRUITS);
        http.expectOne((req) => req.url === `${environment.apiUrl}/products`).flush('boom', {
            status: 500,
            statusText: 'Server Error'
        });
        await fixture.whenStable();

        expect(fixture.componentInstance.products()).toEqual([]);
        expect(fixture.componentInstance.error()).toBe('Une erreur est survenue.');
        expect(notificationService.showError).toHaveBeenCalledWith('Une erreur est survenue.');
    });
});

import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { ProductWithProducerResponseDto } from '@fpm/contracts';
import type { ConfirmDialogService } from '../../../../shared/confirm-dialog/confirm-dialog';
import {
    ADMIN_PRODUCTS_URL,
    CATEGORIES_URL,
    FERME_DU_BOIS,
    FRUITS,
    POMMES,
    productPageProviders,
    settle,
} from '../testing';
import { AdminProductDetail } from './admin-product-detail';

const createConfirmDialog = () => ({
    confirm: vi.fn<ConfirmDialogService['confirm']>(async () => true),
});
const createNotifications = () => ({ showSuccess: vi.fn(), showError: vi.fn() });

/** Réponse d'un mouvement de stock : le produit sans son producteur. */
const withoutProducer = ({ producer, ...product }: ProductWithProducerResponseDto) => ({
    ...product,
    producerId: producer.id,
});

describe('AdminProductDetail', () => {
    let http: HttpTestingController;
    let harness: RouterTestingHarness;
    let notifications: ReturnType<typeof createNotifications>;

    beforeEach(async () => {
        notifications = createNotifications();
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    { path: 'admin/produits', children: [] },
                    { path: 'admin/produits/:id', component: AdminProductDetail },
                ]),
                ...productPageProviders(createConfirmDialog(), notifications),
            ],
        });
        http = TestBed.inject(HttpTestingController);
        harness = await RouterTestingHarness.create();
    });

    afterEach(() => http.verify());

    const element = () => harness.fixture.nativeElement as HTMLElement;
    const text = (node: Element | null | undefined) =>
        node?.textContent?.replace(/\s+/g, ' ').trim();

    const open = async (
        response: { status: 200; product?: ProductWithProducerResponseDto } | { status: number } = {
            status: 200,
        },
    ) => {
        await harness.navigateByUrl(`/admin/produits/${POMMES.id}`);
        const request = http.expectOne(`${ADMIN_PRODUCTS_URL}/${POMMES.id}`);
        if (response.status === 200) {
            const product = ('product' in response && response.product) || POMMES;
            request.flush({ success: true, data: product });
            // La catégorie se charge une fois le produit reçu : l'application n'est stable qu'après.
            const category = await vi.waitFor(() =>
                http.expectOne(`${CATEGORIES_URL}/${product.categoryId}`),
            );
            category.flush({ success: true, data: FRUITS });
        } else {
            request.flush({ message: 'Erreur' }, { status: response.status, statusText: 'Erreur' });
        }
        await settle();
        return element();
    };

    /** Contenu de la fiche, intitulé par intitulé. */
    const details = () =>
        Object.fromEntries(
            [...element().querySelectorAll('dt')].map((term) => [
                text(term),
                text(term.nextElementSibling),
            ]),
        );

    it('affiche les champs du produit, avec le nom de sa catégorie', async () => {
        await open();

        expect(text(element().querySelector('h1'))).toBe('Pommes Golden');
        expect(details()).toEqual({
            Producteur: 'Ferme du Bois',
            Catégorie: 'Fruits',
            'Prix HT': '3,50 €',
            TVA: '5.5 %',
            Vente: 'Au kilo',
            Contenu: '—',
            'Prix de référence': '3,50 €/kg',
            Disponibilité: 'Disponible',
            'En stock': '20',
            'Stock minimum': '5',
        });
        expect(element().querySelector('img')?.getAttribute('src')).toBe(POMMES.image);
    });

    it('affiche le contenu d’un lot, l’indisponibilité et un stock bas', async () => {
        await open({
            status: 200,
            product: {
                ...POMMES,
                unit: 'LOT',
                content: { itemCount: 4, itemSize: { amount: 125, unit: 'g' } },
                stock: 5,
                isAvailable: false,
            },
        });

        expect(details()['Vente']).toBe('Au lot');
        expect(details()['Contenu']).toBe('4 × 125 g');
        expect(details()['Disponibilité']).toBe('Indisponible');
        expect(details()['En stock']).toBe('5 Bas');
    });

    it('affiche « Produit introuvable » sur un 404', async () => {
        await open({ status: 404 });

        expect(element().textContent).toContain('Produit introuvable');
    });

    it('affiche une erreur de chargement sur un 500', async () => {
        await open({ status: 500 });

        expect(text(element().querySelector('.alert-danger'))).toContain(
            'Le produit n’a pas pu être chargé.',
        );
    });

    it("n'offre pas de suppression : un produit se rend indisponible", async () => {
        await open();

        expect(
            [...element().querySelectorAll('button')].some((button) =>
                text(button)?.includes('Supprimer'),
            ),
        ).toBe(false);
    });

    describe('mouvements de stock', () => {
        const quantityInput = () => {
            const input = element().querySelector<HTMLInputElement>('#product-stock-quantity');
            if (!input) throw new Error('champ Quantité absent');
            return input;
        };
        const button = (label: string) => {
            const found = [...element().querySelectorAll<HTMLButtonElement>('button')].find(
                (candidate) => text(candidate) === label,
            );
            if (!found) throw new Error(`bouton ${label} absent`);
            return found;
        };
        const typeQuantity = async (value: string) => {
            quantityInput().value = value;
            quantityInput().dispatchEvent(new Event('input'));
            await settle();
        };

        beforeEach(() => open());

        it('réapprovisionne la quantité saisie, puis recharge la fiche', async () => {
            await typeQuantity('5');
            button('Réapprovisionner').click();

            const request = http.expectOne(`${ADMIN_PRODUCTS_URL}/${POMMES.id}/restock`);
            expect(request.request.method).toBe('POST');
            expect(request.request.body).toEqual({ quantity: 5 });
            expect(request.request.withCredentials).toBe(true);
            request.flush({ success: true, data: withoutProducer({ ...POMMES, stock: 25 }) });

            // Rechargement de la fiche après le mouvement.
            const reload = await vi.waitFor(() =>
                http.expectOne(`${ADMIN_PRODUCTS_URL}/${POMMES.id}`),
            );
            reload.flush({
                success: true,
                data: { ...POMMES, stock: 25 },
            });
            await settle();

            expect(notifications.showSuccess).toHaveBeenCalledWith(
                'Stock de « Pommes Golden » : 25',
            );
            expect(details()['En stock']).toBe('25');
            expect(quantityInput().value).toBe('1');
        });

        it('affiche le message de l’API quand un retrait passerait sous le stock minimum', async () => {
            await typeQuantity('16');
            button('Retirer').click();

            http.expectOne(`${ADMIN_PRODUCTS_URL}/${POMMES.id}/withdraw`).flush(
                { message: 'Le stock (4) ne peut pas être inférieur au stock minimum (5)' },
                { status: 400, statusText: 'Bad Request' },
            );
            await settle();

            expect(notifications.showError).toHaveBeenCalledWith(
                'Le stock (4) ne peut pas être inférieur au stock minimum (5)',
            );
            expect(details()['En stock']).toBe('20');
        });

        it.each(['0', '-2', '1.5', ''])(
            'désactive les boutons pour une quantité %p',
            async (value) => {
                await typeQuantity(value);

                expect(button('Réapprovisionner').disabled).toBe(true);
                expect(button('Retirer').disabled).toBe(true);
            },
        );
    });

    it('lit le producteur du produit, sans requête vers les producteurs', async () => {
        await open();

        expect(details()['Producteur']).toBe(FERME_DU_BOIS.name);
    });
});

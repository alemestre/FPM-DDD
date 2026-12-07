import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { ProductRequestDto, ProductWithProducerResponseDto } from '@fpm/contracts';
import type { ConfirmDialogService } from '../../../../shared/confirm-dialog/confirm-dialog';
import {
    ADMIN_PRODUCERS_URL,
    ADMIN_PRODUCTS_URL,
    BOISSONS,
    CATEGORIES_URL,
    FERME_DU_BOIS,
    FRUITS,
    POMMES,
    productPageProviders,
    settle,
    VERGER_FERME,
} from '../testing';
import { AdminProductForm } from './admin-product-form';

const createConfirmDialog = () => ({
    confirm: vi.fn<ConfirmDialogService['confirm']>(async () => true),
});
const createNotifications = () => ({ showSuccess: vi.fn(), showError: vi.fn() });

/** Champs du formulaire, par id de l'input ou du select. */
const FIELDS = {
    name: 'product-name',
    image: 'product-image',
    producerId: 'product-producer',
    categoryId: 'product-category',
    price: 'product-price',
    vatRate: 'product-vat-rate',
    unit: 'product-unit',
    itemCount: 'product-item-count',
    itemSizeAmount: 'product-item-size-amount',
    itemSizeUnit: 'product-item-size-unit',
    stock: 'product-stock',
    minStock: 'product-min-stock',
} as const;
type Field = keyof typeof FIELDS;
const isField = (name: string): name is Field => name in FIELDS;

/** Corps attendu pour POMMES saisi tel quel. */
const POMMES_BODY: ProductRequestDto = {
    name: POMMES.name,
    image: POMMES.image,
    producerId: FERME_DU_BOIS.id,
    categoryId: FRUITS.id,
    price: 3.5,
    vatRate: 5.5,
    stock: 20,
    minStock: 5,
    unit: 'KG',
    content: null,
    isAvailable: true,
};

describe('AdminProductForm', () => {
    let http: HttpTestingController;
    let harness: RouterTestingHarness;
    let notifications: ReturnType<typeof createNotifications>;

    beforeEach(async () => {
        notifications = createNotifications();
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    { path: 'admin/produits/nouveau', component: AdminProductForm },
                    { path: 'admin/produits/:id/modifier', component: AdminProductForm },
                    { path: 'admin/produits/:id', children: [] },
                ]),
                ...productPageProviders(createConfirmDialog(), notifications),
            ],
        });
        http = TestBed.inject(HttpTestingController);
        harness = await RouterTestingHarness.create();
    });

    afterEach(() => http.verify());

    const element = () => harness.fixture.nativeElement as HTMLElement;
    const field = (name: Field) =>
        element().querySelector<HTMLInputElement | HTMLSelectElement>(`#${FIELDS[name]}`);
    const control = (name: Field) => {
        const found = field(name);
        if (!found) throw new Error(`champ ${name} absent`);
        return found;
    };
    const isAvailableInput = () =>
        element().querySelector<HTMLInputElement>('#product-is-available');
    /** Remplit les champs dans l'ordre de `values`. */
    const fill = async (values: Partial<Record<Field, string>>) => {
        for (const [name, value] of Object.entries(values)) {
            if (!isField(name) || value === undefined) continue;
            const target = control(name);
            target.value = value;
            target.dispatchEvent(new Event('input'));
            target.dispatchEvent(new Event('change'));
            await settle();
        }
    };
    const fillPommes = () =>
        fill({
            name: POMMES.name,
            image: POMMES.image,
            producerId: FERME_DU_BOIS.id,
            categoryId: FRUITS.id,
            price: '3.5',
            stock: '20',
            minStock: '5',
        });
    const submit = async () => {
        element().querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
        await settle();
    };
    const errorsOf = (name: Field) =>
        control(name).closest('div')?.querySelector('.invalid-feedback')?.textContent ?? '';
    const optionsOf = (name: Field) =>
        [...control(name).querySelectorAll('option')].map((option) => option.textContent?.trim());
    const currentUrl = () => TestBed.inject(Router).url;

    /** Producteurs et catégories des listes déroulantes. */
    const flushLists = () => {
        http.expectOne(ADMIN_PRODUCERS_URL).flush({
            success: true,
            data: [FERME_DU_BOIS, VERGER_FERME],
        });
        http.expectOne(CATEGORIES_URL).flush({ success: true, data: [FRUITS, BOISSONS] });
    };

    describe('ajout', () => {
        beforeEach(async () => {
            await harness.navigateByUrl('/admin/produits/nouveau');
            flushLists();
            await settle();
        });

        it('part de valeurs par défaut : au kilo, TVA 5,5 %, stock 0, disponible, sans contenu', () => {
            expect(element().querySelector('h1')?.textContent).toContain('Nouveau produit');
            expect(control('name').value).toBe('');
            expect(control('unit').value).toBe('KG');
            expect(control('vatRate').value).toBe('5.5');
            expect(control('stock').value).toBe('0');
            expect(isAvailableInput()?.checked).toBe(true);
            expect(field('itemCount')).toBeNull();
            expect(field('itemSizeAmount')).toBeNull();
        });

        it('ne propose que les producteurs actifs, et toutes les catégories', () => {
            expect(optionsOf('producerId')).toEqual(['Choisir un producteur', 'Ferme du Bois']);
            expect(optionsOf('categoryId')).toEqual([
                'Choisir une catégorie',
                'Fruits',
                'Boissons',
            ]);
        });

        it('ne propose que les taux de TVA applicables', () => {
            expect(optionsOf('vatRate')).toEqual(['20 %', '10 %', '5,5 %', '2,1 %']);
        });

        it('envoie le taux de TVA choisi comme un nombre', async () => {
            await fillPommes();
            await fill({ vatRate: '20' });
            await submit();

            const request = http.expectOne(ADMIN_PRODUCTS_URL);
            expect(request.request.body).toEqual({ ...POMMES_BODY, vatRate: 20 });
            request.flush({ success: true, data: { ...POMMES, vatRate: 20 } });
            await settle();
        });

        it('crée le produit puis ouvre sa fiche', async () => {
            await fillPommes();
            await submit();

            const request = http.expectOne(ADMIN_PRODUCTS_URL);
            expect(request.request.method).toBe('POST');
            expect(request.request.body).toEqual(POMMES_BODY);
            request.flush({ success: true, data: POMMES });
            await settle();

            await vi.waitFor(() => expect(currentUrl()).toBe(`/admin/produits/${POMMES.id}`));
            expect(notifications.showSuccess).toHaveBeenCalledWith('Produit créé');
        });

        it('envoie le contenu d’un lot : 4 × 125 g', async () => {
            await fillPommes();
            await fill({ unit: 'LOT' });
            await fill({ itemCount: '4', itemSizeAmount: '125', itemSizeUnit: 'g' });
            await submit();

            const request = http.expectOne(ADMIN_PRODUCTS_URL);
            expect(request.request.body).toEqual({
                ...POMMES_BODY,
                unit: 'LOT',
                content: { itemCount: 4, itemSize: { amount: 125, unit: 'g' } },
            });
            request.flush({ success: true, data: POMMES });
            await settle();
        });

        it('mesure une bouteille en volume, sans nombre d’articles', async () => {
            await fillPommes();
            await fill({ unit: 'BOUTEILLE' });

            expect(field('itemCount')).toBeNull();
            expect(optionsOf('itemSizeUnit')).toEqual(['ml', 'l']);

            await fill({ itemSizeAmount: '0.75', itemSizeUnit: 'l' });
            await submit();

            const request = http.expectOne(ADMIN_PRODUCTS_URL);
            expect(request.request.body).toEqual({
                ...POMMES_BODY,
                unit: 'BOUTEILLE',
                content: { itemCount: 1, itemSize: { amount: 0.75, unit: 'l' } },
            });
            request.flush({ success: true, data: POMMES });
            await settle();
        });

        it('envoie une douzaine sans contenu quand la mesure est vide (l’API compte 12 articles)', async () => {
            await fillPommes();
            await fill({ unit: 'DOUZAINE' });
            await submit();

            const request = http.expectOne(ADMIN_PRODUCTS_URL);
            expect(request.request.body).toEqual({
                ...POMMES_BODY,
                unit: 'DOUZAINE',
                content: null,
            });
            request.flush({ success: true, data: POMMES });
            await settle();
        });

        it("n'appelle pas l'API tant que les champs obligatoires sont vides", async () => {
            await submit();

            http.expectNone(ADMIN_PRODUCTS_URL);
            expect(errorsOf('name')).toContain('Le nom est obligatoire.');
            expect(errorsOf('image')).toContain('L’image est obligatoire.');
            expect(errorsOf('producerId')).toContain('Le producteur est obligatoire.');
            expect(errorsOf('categoryId')).toContain('La catégorie est obligatoire.');
            expect(errorsOf('price')).toContain('Le prix est obligatoire.');
        });

        it("refuse les valeurs invalides sans appeler l'API", async () => {
            await fillPommes();
            await fill({ name: 'ab', image: 'pommes.jpg', price: '0', stock: '4' });
            await submit();

            http.expectNone(ADMIN_PRODUCTS_URL);
            expect(errorsOf('name')).toContain('au moins 3 caractères');
            expect(errorsOf('image')).toContain('http:// ou https://');
            expect(errorsOf('price')).toContain('strictement positif');
            expect(errorsOf('stock')).toContain('inférieur au stock minimum');
        });

        it('exige la mesure d’une bouteille', async () => {
            await fillPommes();
            await fill({ unit: 'BOUTEILLE' });
            await submit();

            http.expectNone(ADMIN_PRODUCTS_URL);
            expect(errorsOf('itemSizeAmount')).toContain('La mesure est obligatoire');
        });

        it("affiche le message de l'API sur un refus", async () => {
            await fillPommes();
            await submit();

            http.expectOne(ADMIN_PRODUCTS_URL).flush(
                { message: "Le producteur ou la catégorie du produit n'existe pas" },
                { status: 400, statusText: 'Bad Request' },
            );
            await settle();

            await vi.waitFor(() =>
                expect(element().querySelector('.alert-danger')?.textContent).toContain(
                    "Le producteur ou la catégorie du produit n'existe pas",
                ),
            );
            expect(currentUrl()).toBe('/admin/produits/nouveau');
        });
    });

    describe('modification', () => {
        /** Bouteille d'un producteur depuis désactivé. */
        const CIDRE: ProductWithProducerResponseDto = {
            ...POMMES,
            name: 'Cidre brut',
            price: 6,
            producer: { id: VERGER_FERME.id, name: VERGER_FERME.name },
            categoryId: BOISSONS.id,
            unit: 'BOUTEILLE',
            content: { itemCount: 1, itemSize: { amount: 0.75, unit: 'l' } },
            referencePrice: { amount: 8, unit: 'l' },
            isAvailable: false,
        };

        beforeEach(async () => {
            await harness.navigateByUrl(`/admin/produits/${POMMES.id}/modifier`);
            http.expectOne(`${ADMIN_PRODUCTS_URL}/${POMMES.id}`).flush({
                success: true,
                data: CIDRE,
            });
            flushLists();
            await settle();
        });

        it('pré-remplit les champs, sans le stock qui change depuis la fiche', () => {
            expect(element().querySelector('h1')?.textContent).toContain('Modifier le produit');
            expect(control('name').value).toBe('Cidre brut');
            expect(control('producerId').value).toBe(VERGER_FERME.id);
            expect(control('categoryId').value).toBe(BOISSONS.id);
            expect(control('price').value).toBe('6');
            expect(control('unit').value).toBe('BOUTEILLE');
            expect(control('itemSizeAmount').value).toBe('0.75');
            expect(control('itemSizeUnit').value).toBe('l');
            expect(control('minStock').value).toBe('5');
            expect(field('stock')).toBeNull();
            expect(isAvailableInput()?.checked).toBe(false);
        });

        it('garde le producteur désactivé du produit dans la liste', () => {
            expect(optionsOf('producerId')).toEqual([
                'Choisir un producteur',
                'Ferme du Bois',
                'Verger fermé',
            ]);
        });

        it('enregistre avec PATCH, sans le stock, puis ouvre la fiche', async () => {
            await fill({ price: '6.5' });
            isAvailableInput()?.click();
            await settle();
            await submit();

            const request = http.expectOne(`${ADMIN_PRODUCTS_URL}/${POMMES.id}`);
            expect(request.request.method).toBe('PATCH');
            expect(request.request.body).toEqual({
                name: 'Cidre brut',
                image: POMMES.image,
                producerId: VERGER_FERME.id,
                categoryId: BOISSONS.id,
                price: 6.5,
                vatRate: 5.5,
                minStock: 5,
                unit: 'BOUTEILLE',
                content: { itemCount: 1, itemSize: { amount: 0.75, unit: 'l' } },
                isAvailable: true,
            });
            request.flush({ success: true, data: { ...CIDRE, price: 6.5, isAvailable: true } });
            await settle();

            await vi.waitFor(() => expect(currentUrl()).toBe(`/admin/produits/${POMMES.id}`));
            expect(notifications.showSuccess).toHaveBeenCalledWith('Produit modifié');
        });
    });

    describe('produit dont le taux de TVA n’est plus applicable', () => {
        beforeEach(async () => {
            await harness.navigateByUrl(`/admin/produits/${POMMES.id}/modifier`);
            http.expectOne(`${ADMIN_PRODUCTS_URL}/${POMMES.id}`).flush({
                success: true,
                data: { ...POMMES, vatRate: 7 },
            });
            flushLists();
            await settle();
        });

        it("signale le taux sans appeler l'API", async () => {
            await submit();

            http.expectNone(`${ADMIN_PRODUCTS_URL}/${POMMES.id}`);
            expect(errorsOf('vatRate')).toContain('20 %, 10 %, 5,5 % ou 2,1 %');
        });

        it('enregistre une fois un taux applicable choisi', async () => {
            await fill({ vatRate: '10' });
            await submit();

            const request = http.expectOne(`${ADMIN_PRODUCTS_URL}/${POMMES.id}`);
            expect(request.request.body).toEqual(expect.objectContaining({ vatRate: 10 }));
            request.flush({ success: true, data: { ...POMMES, vatRate: 10 } });
            await settle();
        });
    });
});

import { HttpTestingController } from '@angular/common/http/testing';
import type { ProductWithProducerResponseDto } from '@fpm/contracts';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
    ADMIN_PRODUCERS_URL,
    ADMIN_PRODUCTS_URL,
    BOISSONS,
    FERME_DU_BOIS,
    FRUITS,
    POMMES,
    productPageProviders,
    settle,
    VERGER_FERME
} from '../testing';
import { environment } from '../../../../../environments/environment';

const ADMIN_CATEGORIES_URL = `${environment.apiUrl}/admin/categories`;
import type { ConfirmDialogService } from '../../../../services/confirm-dialog.service';
import { AdminProductList } from './admin-product-list';

/** Indisponible, et en stock bas (stock ≤ stock minimum). */
const CIDRE: ProductWithProducerResponseDto = {
    ...POMMES,
    id: 'f3bb189e-8bf9-4888-9912-ace4e6543002',
    name: 'Cidre brut',
    price: 6,
    stock: 2,
    minStock: 2,
    categoryId: BOISSONS.id,
    unit: 'BOUTEILLE',
    content: { itemCount: 1, itemSize: { amount: 0.75, unit: 'l' } },
    referencePrice: { amount: 8, unit: 'l' },
    isAvailable: false
};

const createConfirmDialog = () => ({
    confirm: vi.fn<ConfirmDialogService['confirm']>(async () => true)
});
const createNotifications = () => ({ showSuccess: vi.fn(), showError: vi.fn() });

describe('AdminProductList', () => {
    let fixture: ComponentFixture<AdminProductList>;
    let http: HttpTestingController;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            imports: [AdminProductList],
            providers: [
                provideRouter([]),
                ...productPageProviders(createConfirmDialog(), createNotifications())
            ]
        });
        http = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(AdminProductList);
        TestBed.tick();
        http.expectOne(ADMIN_CATEGORIES_URL).flush({ success: true, data: [FRUITS, BOISSONS] });
        http.expectOne(ADMIN_PRODUCERS_URL).flush({
            success: true,
            data: [FERME_DU_BOIS, VERGER_FERME]
        });
        http.expectOne((req) => req.url === ADMIN_PRODUCTS_URL).flush({
            success: true,
            data: [POMMES, CIDRE]
        });
        await settle();
    });

    afterEach(() => http.verify());

    const element = () => fixture.nativeElement as HTMLElement;
    const text = (node: Element | null | undefined) =>
        node?.textContent?.replace(/\s+/g, ' ').trim();
    const cells = () =>
        [...element().querySelectorAll('tbody tr')].map((row) =>
            [...row.querySelectorAll('td')].slice(0, 5).map((cell) => text(cell))
        );

    it('affiche le nom, le producteur, le prix HT, le stock et la disponibilité de chaque produit', () => {
        expect(cells()).toEqual([
            ['Pommes Golden', 'Ferme du Bois', '3,50 €', '20', 'Disponible'],
            ['Cidre brut', 'Ferme du Bois', '6,00 €', '2', 'Indisponible']
        ]);
    });

    it('signale un stock bas (stock ≤ stock minimum)', () => {
        const stockBadge = (row: number) =>
            element()
                .querySelectorAll('tbody tr')
                [row]?.querySelectorAll('td')[3]
                ?.querySelector('.badge');

        expect(stockBadge(0)?.classList).not.toContain('text-bg-warning');
        expect(stockBadge(1)?.classList).toContain('text-bg-warning');
    });

    it('trie par prix au clic sur l’en-tête, dans un sens puis dans l’autre', async () => {
        const sortByPrice = async () => {
            const header = [...element().querySelectorAll('thead th')].find(
                (th) => text(th) === 'Prix HT'
            );
            header?.querySelector('button')?.click();
            await settle();
        };

        await sortByPrice();
        expect(cells().map(([name]) => name)).toEqual(['Pommes Golden', 'Cidre brut']);

        await sortByPrice();
        expect(cells().map(([name]) => name)).toEqual(['Cidre brut', 'Pommes Golden']);
    });

    it('donne les liens vers la fiche et la modification, sans suppression', () => {
        expect(
            element().querySelector('a[aria-label="Voir Pommes Golden"]')?.getAttribute('href')
        ).toBe(`/${POMMES.id}`);
        expect(
            element().querySelector('a[aria-label="Modifier Pommes Golden"]')?.getAttribute('href')
        ).toBe(`/${POMMES.id}/modifier`);
        expect(element().querySelector('button[aria-label^="Supprimer"]')).toBeNull();
    });

    describe('filtres de la table', () => {
        const filterSelect = (label: string) => {
            const labelCell = [...element().querySelectorAll('app-table-filters .col-3')].find(
                (cell) => text(cell) === label
            );
            const select = labelCell?.nextElementSibling?.querySelector('select');
            if (!select) throw new Error(`filtre ${label} absent`);
            return select;
        };
        const choose = (label: string, value: string) => {
            const select = filterSelect(label);
            select.value = value;
            select.dispatchEvent(new Event('change'));
            fixture.detectChanges();
        };
        // Pas de settle après le clic : l'application reste instable tant que la requête rechargée attend sa réponse.
        const apply = () => {
            const button = [
                ...element().querySelectorAll<HTMLButtonElement>('app-table-filters button')
            ].find((candidate) => text(candidate) === 'Appliquer');
            if (!button) throw new Error('bouton Appliquer absent');
            button.click();
            TestBed.tick();
        };

        it('propose la disponibilité, les catégories et les producteurs chargés', () => {
            const options = (label: string) =>
                [...filterSelect(label).options].map((option) => text(option));

            expect(options('Disponibilité')).toEqual(['', 'Disponible', 'Indisponible']);
            expect(options('Catégorie')).toEqual(['', 'Fruits', 'Boissons']);
            expect(options('Producteur')).toEqual(['', 'Ferme du Bois', 'Verger fermé']);
        });

        it('recharge les produits d’un producteur avec producerId', async () => {
            choose('Producteur', FERME_DU_BOIS.id);
            apply();

            const request = http.expectOne((req) => req.url === ADMIN_PRODUCTS_URL);
            expect(request.request.params.get('producerId')).toBe(FERME_DU_BOIS.id);
            request.flush({ success: true, data: [POMMES] });
            await settle();

            expect(cells().map(([name]) => name)).toEqual([POMMES.name]);
        });

        it('recharge les produits filtrés avec isAvailable et categoryId', async () => {
            choose('Disponibilité', 'false');
            choose('Catégorie', BOISSONS.id);
            apply();

            const request = http.expectOne((req) => req.url === ADMIN_PRODUCTS_URL);
            expect(request.request.params.get('isAvailable')).toBe('false');
            expect(request.request.params.get('categoryId')).toBe(BOISSONS.id);
            request.flush({ success: true, data: [CIDRE] });
            await settle();

            expect(cells().map(([name]) => name)).toEqual(['Cidre brut']);
        });
    });
});

import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ADMIN_CUSTOMERS_URL, MARIE_DURAND, customerPageProviders, settle } from '../testing';
import type { ConfirmDialogService } from '../../../../shared/confirm-dialog/confirm-dialog';
import { AdminCustomerList } from './admin-customer-list';

const PAUL_LE_GALL = {
    ...MARIE_DURAND,
    id: '7a1e2b3c-4d5e-4f60-8a9b-0c1d2e3f4a5b',
    email: 'paul.legall@example.fr',
    firstName: 'Paul',
    lastName: 'Le Gall',
    phone: '07 98 76 54 32',
    address: { ...MARIE_DURAND.address, city: 'Brest' },
    emailVerified: false
};

const createConfirmDialog = () => ({
    confirm: vi.fn<ConfirmDialogService['confirm']>(async () => true)
});
const createNotifications = () => ({ showSuccess: vi.fn(), showError: vi.fn() });

describe('AdminCustomerList', () => {
    let fixture: ComponentFixture<AdminCustomerList>;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [AdminCustomerList],
            providers: [
                provideRouter([]),
                ...customerPageProviders(createConfirmDialog(), createNotifications())
            ]
        });
        http = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(AdminCustomerList);
        TestBed.tick();
    });

    afterEach(() => http.verify());

    const element = () => fixture.nativeElement as HTMLElement;
    const load = async (data: unknown[]) => {
        http.expectOne((request) => request.url === ADMIN_CUSTOMERS_URL).flush({
            success: true,
            data
        });
        await settle();
    };
    const cells = () =>
        [...element().querySelectorAll('tbody tr')].map((row) =>
            [...row.querySelectorAll('td')].slice(0, 6).map((cell) => cell.textContent?.trim())
        );

    it('demande tous les clients au départ, avec le cookie de session', async () => {
        const request = http.expectOne((req) => req.url === ADMIN_CUSTOMERS_URL);

        expect(request.request.params.keys()).toEqual([]);
        expect(request.request.withCredentials).toBe(true);
        request.flush({ success: true, data: [] });
        await settle();
    });

    describe('filtres de la table', () => {
        const filterSelect = (label: string) => {
            const labelCell = [...element().querySelectorAll('app-table-filters .col-3')].find(
                (cell) => cell.textContent?.trim() === label
            );
            const select = labelCell?.nextElementSibling?.querySelector('select');
            if (!select) throw new Error(`filtre ${label} absent`);
            return select;
        };
        const filterButton = (text: string) => {
            const button = [
                ...element().querySelectorAll<HTMLButtonElement>('app-table-filters button')
            ].find((candidate) => candidate.textContent?.trim() === text);
            if (!button) throw new Error(`bouton ${text} absent`);
            return button;
        };
        const choose = (label: string, value: string) => {
            const select = filterSelect(label);
            select.value = value;
            select.dispatchEvent(new Event('change'));
            fixture.detectChanges();
        };
        // Pas de settle après le clic : l'application reste instable tant que la requête rechargée attend sa réponse.
        const click = (text: string) => {
            filterButton(text).click();
            TestBed.tick();
        };

        beforeEach(() => load([MARIE_DURAND]));

        it('propose la vérification de l’e-mail et le statut, sans filtre actif au départ', () => {
            const options = (label: string) =>
                [...filterSelect(label).options].map((option) => option.textContent?.trim());

            expect(options('E-mail')).toEqual(['', 'Vérifié', 'En attente']);
            expect(options('Status')).toEqual(['', 'Active', 'Inactive']);
            expect(filterButton('Filtres (0)')).toBeTruthy();
        });

        it('recharge les clients non vérifiés avec emailVerified=false', async () => {
            choose('E-mail', 'false');
            click('Appliquer');

            const request = http.expectOne((req) => req.url === ADMIN_CUSTOMERS_URL);
            expect(request.request.params.get('emailVerified')).toBe('false');
            expect(request.request.params.has('isActive')).toBe(false);
            request.flush({ success: true, data: [PAUL_LE_GALL] });
            await settle();

            expect(cells().map(([firstName, lastName]) => `${firstName} ${lastName}`)).toEqual([
                'Paul Le Gall'
            ]);
        });

        it('combine les deux filtres : emailVerified=true et isActive=false', async () => {
            choose('E-mail', 'true');
            choose('Status', 'false');
            click('Appliquer');

            const request = http.expectOne((req) => req.url === ADMIN_CUSTOMERS_URL);
            expect(request.request.params.get('emailVerified')).toBe('true');
            expect(request.request.params.get('isActive')).toBe('false');
            request.flush({ success: true, data: [MARIE_DURAND] });
            await settle();
        });

        it('revient à tous les clients, sans paramètre, après Réinitialiser', async () => {
            choose('Status', 'true');
            click('Appliquer');
            http.expectOne((req) => req.url === ADMIN_CUSTOMERS_URL).flush({
                success: true,
                data: [MARIE_DURAND]
            });
            await settle();

            click('Réinitialiser');

            const request = http.expectOne((req) => req.url === ADMIN_CUSTOMERS_URL);
            expect(request.request.params.keys()).toEqual([]);
            request.flush({ success: true, data: [MARIE_DURAND, PAUL_LE_GALL] });
            await settle();

            expect(cells()).toHaveLength(2);
        });
    });

    it('affiche le prénom, le nom, l’e-mail, sa vérification, le téléphone et la ville de chaque client', async () => {
        await load([MARIE_DURAND, PAUL_LE_GALL]);

        expect(cells()).toEqual([
            ['Marie', 'Durand', 'marie.durand@example.fr', 'Vérifié', '06 12 34 56 78', 'Quimper'],
            ['Paul', 'Le Gall', 'paul.legall@example.fr', 'En attente', '07 98 76 54 32', 'Brest']
        ]);
        expect(element().querySelector('tbody tr:first-child .badge')?.classList).toContain(
            'text-bg-success'
        );
        expect(element().querySelector('tbody tr:last-child .badge')?.classList).toContain(
            'text-bg-warning'
        );
        expect(element().querySelector('a[href="mailto:marie.durand@example.fr"]')).not.toBeNull();
        expect(element().querySelector('a[href="tel:06 12 34 56 78"]')).not.toBeNull();
    });

    it('trie par prénom ou par nom au clic sur l’en-tête', async () => {
        await load([PAUL_LE_GALL, MARIE_DURAND]);
        const sortBy = async (header: string) => {
            [...element().querySelectorAll<HTMLButtonElement>('th button')]
                .find((button) => button.textContent?.trim() === header)
                ?.click();
            await settle();
        };
        const names = () => cells().map(([firstName, lastName]) => `${firstName} ${lastName}`);

        await sortBy('Nom');
        expect(names()).toEqual(['Marie Durand', 'Paul Le Gall']);

        await sortBy('Prénom');
        await sortBy('Prénom');
        expect(names()).toEqual(['Paul Le Gall', 'Marie Durand']);
    });

    it('donne le lien vers la fiche', async () => {
        await load([MARIE_DURAND]);

        expect(
            element().querySelector('a[aria-label="Voir Marie Durand"]')?.getAttribute('href')
        ).toBe(`/${MARIE_DURAND.id}`);
    });

    it("n'offre ni ajout, ni modification, ni suppression : le client gère son profil lui-même", async () => {
        await load([MARIE_DURAND]);

        expect(element().querySelector('a[routerLink="nouveau"], a[href="/nouveau"]')).toBeNull();
        expect(element().querySelector('[aria-label^="Modifier"]')).toBeNull();
        expect(element().querySelector('[aria-label^="Supprimer"]')).toBeNull();
    });

    it('affiche un message quand il n’y a aucun client', async () => {
        await load([]);

        expect(element().textContent).toContain("Aucun client pour l'instant");
    });

    it('affiche une erreur de chargement', async () => {
        http.expectOne((request) => request.url === ADMIN_CUSTOMERS_URL).flush(
            { message: 'Erreur' },
            { status: 500, statusText: 'Erreur' }
        );
        await settle();

        expect(element().querySelector('.alert-danger')?.textContent).toContain(
            'Erreur lors du chargement des clients.'
        );
    });
});

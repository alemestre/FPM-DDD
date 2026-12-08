import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ADMIN_ORDERS_URL, ORDER_2026_11_7, orderPageProviders, settle } from '../testing';
import type { ConfirmDialogService } from '../../../../shared/confirm-dialog/confirm-dialog';
import type { OrderResponseDto } from '@fpm/contracts';
import { AdminOrderList } from './admin-order-list';

const ORDER_2026_11_8: OrderResponseDto = {
    ...ORDER_2026_11_7,
    id: '8f1a2b3c-4d5e-4f60-8a9b-0c1d2e3f4a6b',
    number: '2026-11-8',
    status: 'READY',
    createdAt: '2026-11-17T08:30:00.000Z',
    estimatedPickupDate: '2026-11-19',
    contact: { ...ORDER_2026_11_7.contact, firstName: 'Paul', lastName: 'Le Gall' },
    total: 42
};
const ORDER_2026_11_10: OrderResponseDto = {
    ...ORDER_2026_11_7,
    id: '9a2b3c4d-5e6f-4a70-8b9c-1d2e3f4a5b6c',
    number: '2026-11-10',
    status: 'CANCELLED',
    createdAt: '2026-11-18T09:00:00.000Z',
    total: 3.2
};

const createConfirmDialog = () => ({
    confirm: vi.fn<ConfirmDialogService['confirm']>(async () => true)
});
const createNotifications = () => ({ showSuccess: vi.fn(), showError: vi.fn() });

describe('AdminOrderList', () => {
    let fixture: ComponentFixture<AdminOrderList>;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [AdminOrderList],
            providers: [
                provideRouter([]),
                ...orderPageProviders(createConfirmDialog(), createNotifications())
            ]
        });
        http = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(AdminOrderList);
        TestBed.tick();
    });

    afterEach(() => http.verify());

    const element = () => fixture.nativeElement as HTMLElement;
    const load = async (data: unknown[]) => {
        http.expectOne((request) => request.url === ADMIN_ORDERS_URL).flush({
            success: true,
            data
        });
        await settle();
    };
    const cells = () =>
        [...element().querySelectorAll('tbody tr')].map((row) =>
            [...row.querySelectorAll('td')]
                .slice(0, 6)
                .map((cell) => cell.textContent?.trim().replace(/\s/g, ' '))
        );
    const numbers = () => cells().map(([number]) => number);
    const header = (label: string) =>
        [...element().querySelectorAll('thead th')].find((th) => th.textContent?.trim() === label);
    const sortBy = async (label: string) => {
        header(label)?.querySelector('button')?.click();
        fixture.detectChanges();
        await settle();
    };

    it('demande toutes les commandes au départ, avec le cookie de session', async () => {
        const request = http.expectOne((req) => req.url === ADMIN_ORDERS_URL);

        expect(request.request.params.keys()).toEqual([]);
        expect(request.request.withCredentials).toBe(true);
        request.flush({ success: true, data: [] });
        await settle();
    });

    it('affiche une ligne par commande, dans l’ordre de l’API, à l’heure de la boutique', async () => {
        await load([ORDER_2026_11_8, ORDER_2026_11_7]);

        expect(element().querySelector('h1')?.textContent).toContain('Commandes');
        expect(cells()).toEqual([
            [
                '2026-11-8',
                '17/11/2026 09:30',
                'Paul Le Gall',
                '19/11/2026',
                '42,00 €',
                'Prête à retirer'
            ],
            ['2026-11-7', '16/11/2026 12:00', 'Marie Durand', '18/11/2026', '10,55 €', 'En attente']
        ]);
    });

    it('trie le numéro dans l’ordre naturel, puis le total', async () => {
        await load([ORDER_2026_11_10, ORDER_2026_11_8, ORDER_2026_11_7]);

        await sortBy('Numéro');
        expect(numbers()).toEqual(['2026-11-7', '2026-11-8', '2026-11-10']);

        await sortBy('Total TTC');
        expect(numbers()).toEqual(['2026-11-10', '2026-11-7', '2026-11-8']);
        expect(header('Client')?.querySelector('button')).toBeNull();
    });

    it('propose seulement la fiche : ni ajout, ni modification, ni suppression', async () => {
        await load([ORDER_2026_11_7]);

        expect(
            element().querySelector('a[aria-label="Voir 2026-11-7"]')?.getAttribute('href')
        ).toBe(`/${ORDER_2026_11_7.id}`);
        expect(element().querySelector('a[href="/nouveau"]')).toBeNull();
        expect(element().querySelector('[aria-label^="Modifier"]')).toBeNull();
        expect(element().querySelector('[aria-label^="Supprimer"]')).toBeNull();
    });

    it('recharge les commandes filtrées sur le statut avec status=READY', async () => {
        await load([ORDER_2026_11_7, ORDER_2026_11_8]);
        const labelCell = [...element().querySelectorAll('app-table-filters .col-3')].find(
            (cell) => cell.textContent?.trim() === 'Statut'
        );
        const select = labelCell?.nextElementSibling?.querySelector('select');
        if (!select) throw new Error('filtre Statut absent');
        expect([...select.options].map((option) => option.textContent?.trim())).toEqual([
            '',
            'En attente',
            'En préparation',
            'Prête à retirer',
            'Retirée',
            'Annulée'
        ]);

        select.value = 'READY';
        select.dispatchEvent(new Event('change'));
        fixture.detectChanges();
        const apply = [
            ...element().querySelectorAll<HTMLButtonElement>('app-table-filters button')
        ].find((button) => button.textContent?.trim() === 'Appliquer');
        apply?.click();
        TestBed.tick();

        const request = http.expectOne((req) => req.url === ADMIN_ORDERS_URL);
        expect(request.request.params.get('status')).toBe('READY');
        request.flush({ success: true, data: [ORDER_2026_11_8] });
        await settle();

        expect(numbers()).toEqual(['2026-11-8']);
    });

    it('affiche un message quand il n’y a aucune commande', async () => {
        await load([]);

        expect(element().textContent).toContain("Aucune commande pour l'instant");
    });

    it('affiche une erreur de chargement', async () => {
        http.expectOne((request) => request.url === ADMIN_ORDERS_URL).flush(
            { message: 'Erreur' },
            { status: 500, statusText: 'Erreur' }
        );
        await settle();

        expect(element().querySelector('.alert-danger')?.textContent).toContain(
            'Erreur lors du chargement des commandes.'
        );
    });
});

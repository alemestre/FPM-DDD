import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ADMIN_ORDERS_URL, ORDER_2026_11_7, orderPageProviders, settle } from '../testing';
import type { ConfirmDialogService } from '../../../../shared/confirm-dialog/confirm-dialog';
import type { OrderResponseDto } from '@fpm/contracts';
import { AdminOrderDetail } from './admin-order-detail';

const createConfirmDialog = () => ({
    confirm: vi.fn<ConfirmDialogService['confirm']>(async () => true)
});
const createNotifications = () => ({ showSuccess: vi.fn(), showError: vi.fn() });

/** Intl sépare les milliers et le symbole € par des espaces insécables. */
const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim();

describe('AdminOrderDetail', () => {
    let http: HttpTestingController;
    let harness: RouterTestingHarness;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    { path: 'admin/commandes', children: [] },
                    { path: 'admin/commandes/:id', component: AdminOrderDetail }
                ]),
                ...orderPageProviders(createConfirmDialog(), createNotifications())
            ]
        });
        http = TestBed.inject(HttpTestingController);
        harness = await RouterTestingHarness.create();
    });

    afterEach(() => http.verify());

    const open = async (
        response: { status: 200; order?: OrderResponseDto } | { status: number } = { status: 200 }
    ) => {
        await harness.navigateByUrl(`/admin/commandes/${ORDER_2026_11_7.id}`);
        const request = http.expectOne(`${ADMIN_ORDERS_URL}/${ORDER_2026_11_7.id}`);
        expect(request.request.withCredentials).toBe(true);
        if (response.status === 200) {
            request.flush({
                success: true,
                data: ('order' in response && response.order) || ORDER_2026_11_7
            });
        } else {
            request.flush({ message: 'Erreur' }, { status: response.status, statusText: 'Erreur' });
        }
        await settle();
        return harness.fixture.nativeElement as HTMLElement;
    };

    it('affiche le numéro, la date à l’heure de la boutique et le statut', async () => {
        const element = await open();

        expect(text(element.querySelector('h1'))).toBe('Commande n° 2026-11-7');
        expect(text(element.querySelector('header p'))).toBe('Passée le 16/11/2026 12:00');
        expect(text(element.querySelector('header .badge'))).toBe('En attente');
    });

    it('affiche les produits, les quantités et les totaux', async () => {
        const element = await open();

        const rows = [...element.querySelectorAll('tbody tr')].map((row) =>
            [...row.querySelectorAll('td')].map((cell) => text(cell))
        );
        expect(rows).toEqual([['Pommes TVA 5.5 %', '2,50 €', '4', '4', '10,55 €']]);
        const totals = [...element.querySelectorAll('dl dt')].map((term) => [
            text(term),
            text(term.nextElementSibling)
        ]);
        expect(totals).toEqual([
            ['Sous-total HT', '10,00 €'],
            ['TVA', '0,55 €'],
            ['Total TTC', '10,55 €']
        ]);
    });

    it('signale une commande modifiée et la quantité retenue', async () => {
        const order: OrderResponseDto = {
            ...ORDER_2026_11_7,
            isModified: true,
            items: [{ ...ORDER_2026_11_7.items[0], confirmedQuantity: 0 }]
        };
        const element = await open({ status: 200, order });

        expect(text(element.querySelector('header'))).toContain('Modifiée');
        const row = element.querySelector('tbody tr');
        expect(row?.classList).toContain('text-secondary');
        expect(text(row?.querySelectorAll('td')[3])).toBe('0');
    });

    it('affiche le retrait prévu, le contact et l’adresse de facturation', async () => {
        const element = await open();

        expect(element.textContent).toContain('18/11/2026');
        expect(element.querySelector('a[href="mailto:marie.durand@example.fr"]')).not.toBeNull();
        expect(element.querySelector('a[href="tel:06 12 34 56 78"]')).not.toBeNull();
        expect(text(element.querySelector('address'))).toBe('1 rue des Lilas 29000 Quimper');
    });

    it('ne propose ni modification ni suppression', async () => {
        const element = await open();

        expect(element.querySelector('a[href$="/modifier"]')).toBeNull();
        expect(element.querySelector('button')).toBeNull();
    });

    it.each([404, 400])('affiche « Commande introuvable. » pour un %s', async (status) => {
        const element = await open({ status });

        expect(text(element.querySelector('.alert-warning'))).toBe('Commande introuvable.');
    });

    it('affiche une erreur de chargement', async () => {
        const element = await open({ status: 500 });

        expect(element.querySelector('.alert-danger')?.textContent).toContain(
            'La commande n’a pas pu être chargée.'
        );
    });
});

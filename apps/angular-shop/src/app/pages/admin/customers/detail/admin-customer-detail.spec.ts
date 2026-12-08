import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ADMIN_CUSTOMERS_URL, MARIE_DURAND, customerPageProviders, settle } from '../testing';
import type { ConfirmDialogService } from '../../../../shared/confirm-dialog/confirm-dialog';
import type { AdminCustomerResponseDto } from '@fpm/contracts';
import { AdminCustomerDetail } from './admin-customer-detail';

const createConfirmDialog = () => ({
    confirm: vi.fn<ConfirmDialogService['confirm']>(async () => true)
});
const createNotifications = () => ({ showSuccess: vi.fn(), showError: vi.fn() });

describe('AdminCustomerDetail', () => {
    let http: HttpTestingController;
    let harness: RouterTestingHarness;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    { path: 'admin/clients', children: [] },
                    { path: 'admin/clients/:id', component: AdminCustomerDetail }
                ]),
                ...customerPageProviders(createConfirmDialog(), createNotifications())
            ]
        });
        http = TestBed.inject(HttpTestingController);
        harness = await RouterTestingHarness.create();
    });

    afterEach(() => http.verify());

    const open = async (
        response: { status: 200; customer?: AdminCustomerResponseDto } | { status: number } = {
            status: 200
        }
    ) => {
        await harness.navigateByUrl(`/admin/clients/${MARIE_DURAND.id}`);
        const request = http.expectOne(`${ADMIN_CUSTOMERS_URL}/${MARIE_DURAND.id}`);
        if (response.status === 200) {
            request.flush({
                success: true,
                data: ('customer' in response && response.customer) || MARIE_DURAND
            });
        } else {
            request.flush({ message: 'Erreur' }, { status: response.status, statusText: 'Erreur' });
        }
        await settle();
        return harness.fixture.nativeElement as HTMLElement;
    };

    /** Contenu de la fiche, intitulé par intitulé. */
    const details = (element: HTMLElement) =>
        Object.fromEntries(
            [...element.querySelectorAll('dt')].map((term) => [
                term.textContent?.trim(),
                term.nextElementSibling?.textContent?.replace(/\s+/g, ' ').trim()
            ])
        );

    it('affiche tous les champs du client', async () => {
        const element = await open();

        expect(element.querySelector('h1')?.textContent).toContain('Marie Durand');
        expect(details(element)).toEqual({
            Nom: 'Marie Durand',
            'E-mail': 'marie.durand@example.fr',
            Vérification: 'Vérifié',
            Téléphone: '06 12 34 56 78',
            Adresse: '1 rue des Lilas 29000 Quimper'
        });
        expect(element.querySelector('a[href="mailto:marie.durand@example.fr"]')).not.toBeNull();
        expect(element.querySelector('a[href="tel:06 12 34 56 78"]')).not.toBeNull();
    });

    it("affiche le complément d'adresse", async () => {
        const element = await open({
            status: 200,
            customer: { ...MARIE_DURAND, address: { ...MARIE_DURAND.address, line2: 'Bât. B' } }
        });

        expect(details(element)['Adresse']).toBe('1 rue des Lilas Bât. B 29000 Quimper');
    });

    it('affiche « En attente » pour un e-mail non vérifié', async () => {
        const element = await open({
            status: 200,
            customer: { ...MARIE_DURAND, emailVerified: false }
        });

        expect(details(element)['Vérification']).toBe('En attente');
    });

    it("n'offre ni modification ni suppression", async () => {
        const element = await open();

        const actions = [...element.querySelectorAll('a, button')].map((node) =>
            node.textContent?.trim()
        );
        expect(actions).not.toContain('Modifier');
        expect(actions).not.toContain('Supprimer');
    });

    it('affiche « Client introuvable » sur un 404', async () => {
        const element = await open({ status: 404 });

        expect(element.textContent).toContain('Client introuvable');
    });

    it('affiche une erreur de chargement sur un 500', async () => {
        const element = await open({ status: 500 });

        expect(element.querySelector('.alert-danger')?.textContent).toContain(
            'Le client n’a pas pu être chargé.'
        );
    });
});

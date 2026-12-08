import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
    ADMIN_ADMINISTRATORS_URL,
    ALEX_MARTIN,
    LOU_KERJEAN,
    SAM_LE_BRIS,
    administratorPageProviders,
    settle
} from '../testing';
import type { ConfirmDialogService } from '../../../../shared/confirm-dialog/confirm-dialog';
import type { AdministratorResponseDto } from '@fpm/contracts';
import { AdministratorDetail } from './administrator-detail';

const createConfirmDialog = () => ({
    confirm: vi.fn<ConfirmDialogService['confirm']>(async () => true)
});
const createNotifications = () => ({ showSuccess: vi.fn(), showError: vi.fn() });

describe('AdministratorDetail', () => {
    let http: HttpTestingController;
    let harness: RouterTestingHarness;
    let confirmDialog: ReturnType<typeof createConfirmDialog>;
    let notifications: ReturnType<typeof createNotifications>;

    beforeEach(async () => {
        confirmDialog = createConfirmDialog();
        notifications = createNotifications();
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    { path: 'admin/administrateurs', children: [] },
                    { path: 'admin/administrateurs/:id', component: AdministratorDetail }
                ]),
                ...administratorPageProviders(confirmDialog, notifications)
            ]
        });
        http = TestBed.inject(HttpTestingController);
        harness = await RouterTestingHarness.create();
    });

    afterEach(() => http.verify());

    const open = async (
        response: { status: 200; administrator?: AdministratorResponseDto } | { status: number } = {
            status: 200
        }
    ) => {
        await harness.navigateByUrl(`/admin/administrateurs/${ALEX_MARTIN.id}`);
        const request = http.expectOne(`${ADMIN_ADMINISTRATORS_URL}/${ALEX_MARTIN.id}`);
        if (response.status === 200) {
            request.flush({
                success: true,
                data: ('administrator' in response && response.administrator) || ALEX_MARTIN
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
    const currentUrl = () => TestBed.inject(Router).url;

    it('affiche le nom, l’e-mail et le statut', async () => {
        const element = await open();

        expect(element.querySelector('h1')?.textContent?.trim()).toBe('Alex Martin');
        expect(details(element)).toEqual({
            Nom: 'Alex Martin',
            'E-mail': 'alex.martin@example.fr',
            Statut: 'Actif'
        });
        expect(element.querySelector('a[href="mailto:alex.martin@example.fr"]')).toBeTruthy();
    });

    it('affiche « Inactif » pour un administrateur désactivé', async () => {
        const element = await open({ status: 200, administrator: SAM_LE_BRIS });
        expect(details(element)['Statut']).toBe('Inactif');
    });

    it('affiche « Invitation en attente » tant que l’administrateur n’a pas choisi son mot de passe', async () => {
        const element = await open({ status: 200, administrator: LOU_KERJEAN });
        expect(details(element)['Statut']).toBe('Invitation en attente');
        expect(element.querySelector('.badge')?.classList).toContain('text-bg-warning');
    });

    it('donne le lien vers la modification', async () => {
        const element = await open();
        expect(element.querySelector('a[href$="/modifier"]')?.getAttribute('href')).toBe(
            `/admin/administrateurs/${ALEX_MARTIN.id}/modifier`
        );
    });

    it('supprime après confirmation, puis revient à la liste', async () => {
        const element = await open();
        [...element.querySelectorAll('button')]
            .find((button) => button.textContent?.trim() === 'Supprimer')
            ?.click();
        await settle();

        expect(confirmDialog.confirm).toHaveBeenCalled();
        const request = http.expectOne(`${ADMIN_ADMINISTRATORS_URL}/${ALEX_MARTIN.id}`);
        expect(request.request.method).toBe('DELETE');
        request.flush(null, { status: 204, statusText: 'No Content' });
        await settle();

        await vi.waitFor(() => expect(currentUrl()).toBe('/admin/administrateurs'));
        expect(notifications.showSuccess).toHaveBeenCalledWith(
            'Administrateur « Alex Martin » supprimé'
        );
    });

    it('affiche « Administrateur introuvable » sur un 404', async () => {
        const element = await open({ status: 404 });
        expect(element.querySelector('.alert-warning')?.textContent).toContain(
            'Administrateur introuvable.'
        );
    });

    it('affiche une erreur de chargement sur un 500', async () => {
        const element = await open({ status: 500 });
        expect(element.querySelector('.alert-danger')?.textContent).toContain(
            'L’administrateur n’a pas pu être chargé.'
        );
    });
});

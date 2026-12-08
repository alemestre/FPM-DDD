import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
    ADMIN_ADMINISTRATORS_URL,
    ALEX_MARTIN,
    LOU_KERJEAN,
    SAM_LE_BRIS,
    administratorPageProviders,
    settle
} from '../testing';
import type { ConfirmDialogService } from '../../../../shared/confirm-dialog/confirm-dialog';
import { AdministratorList } from './administrator-list';

const createConfirmDialog = () => ({
    confirm: vi.fn<ConfirmDialogService['confirm']>(async () => true)
});
const createNotifications = () => ({ showSuccess: vi.fn(), showError: vi.fn() });

describe('AdministratorList', () => {
    let fixture: ComponentFixture<AdministratorList>;
    let http: HttpTestingController;
    let confirmDialog: ReturnType<typeof createConfirmDialog>;
    let notifications: ReturnType<typeof createNotifications>;

    beforeEach(() => {
        confirmDialog = createConfirmDialog();
        notifications = createNotifications();
        TestBed.configureTestingModule({
            imports: [AdministratorList],
            providers: [
                provideRouter([]),
                ...administratorPageProviders(confirmDialog, notifications)
            ]
        });
        http = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(AdministratorList);
        TestBed.tick();
    });

    afterEach(() => http.verify());

    const element = () => fixture.nativeElement as HTMLElement;
    const load = async (data: unknown[]) => {
        http.expectOne((request) => request.url === ADMIN_ADMINISTRATORS_URL).flush({
            success: true,
            data
        });
        await settle();
    };
    const cells = () =>
        [...element().querySelectorAll('tbody tr')].map((row) =>
            [...row.querySelectorAll('td')].slice(0, 4).map((cell) => cell.textContent?.trim())
        );

    it('demande tous les administrateurs au départ, avec le cookie de session', async () => {
        const request = http.expectOne((req) => req.url === ADMIN_ADMINISTRATORS_URL);
        expect(request.request.withCredentials).toBe(true);
        expect(request.request.params.keys()).toEqual([]);
        request.flush({ success: true, data: [] });
        await settle();
    });

    it('affiche le prénom, le nom, l’e-mail et le statut de chaque administrateur', async () => {
        await load([ALEX_MARTIN, LOU_KERJEAN, SAM_LE_BRIS]);

        expect(cells()).toEqual([
            ['Alex', 'Martin', 'alex.martin@example.fr', 'Actif'],
            ['Lou', 'Kerjean', 'lou.kerjean@example.fr', 'Invitation en attente'],
            ['Sam', 'Le Bris', 'sam.lebris@example.fr', 'Inactif']
        ]);
    });

    it('propose l’ajout, la fiche et la modification', async () => {
        await load([ALEX_MARTIN]);

        expect(element().querySelector('a[href="/nouveau"]')?.textContent).toContain(
            'Nouvel administrateur'
        );
        expect(
            element().querySelector('a[aria-label="Voir Alex Martin"]')?.getAttribute('href')
        ).toBe(`/${ALEX_MARTIN.id}`);
        expect(
            element().querySelector('a[aria-label="Modifier Alex Martin"]')?.getAttribute('href')
        ).toBe(`/${ALEX_MARTIN.id}/modifier`);
    });

    describe('suppression', () => {
        const deleteButton = () =>
            element().querySelector<HTMLButtonElement>(
                'button[aria-label="Supprimer Alex Martin"]'
            );

        beforeEach(() => load([ALEX_MARTIN, SAM_LE_BRIS]));

        it('supprime après confirmation, puis recharge la liste', async () => {
            deleteButton()?.click();
            await settle();

            expect(confirmDialog.confirm).toHaveBeenCalledWith({
                title: 'Supprimer l’administrateur',
                message: 'Supprimer définitivement l’administrateur « Alex Martin » ?'
            });
            const request = http.expectOne(`${ADMIN_ADMINISTRATORS_URL}/${ALEX_MARTIN.id}`);
            expect(request.request.method).toBe('DELETE');
            request.flush(null, { status: 204, statusText: 'No Content' });
            await settle();

            expect(notifications.showSuccess).toHaveBeenCalledWith(
                'Administrateur « Alex Martin » supprimé'
            );
            TestBed.tick();
            await load([SAM_LE_BRIS]);
            expect(cells()).toHaveLength(1);
        });

        it("n'appelle pas l'API si la suppression est annulée", async () => {
            confirmDialog.confirm.mockResolvedValueOnce(false);
            deleteButton()?.click();
            await settle();

            http.expectNone(`${ADMIN_ADMINISTRATORS_URL}/${ALEX_MARTIN.id}`);
        });

        it("affiche le message de l'API sur un refus", async () => {
            deleteButton()?.click();
            await settle();

            http.expectOne(`${ADMIN_ADMINISTRATORS_URL}/${ALEX_MARTIN.id}`).flush(
                { message: 'Le dernier administrateur ne peut pas être supprimé' },
                { status: 409, statusText: 'Conflict' }
            );
            await settle();

            expect(notifications.showError).toHaveBeenCalledWith(
                'Le dernier administrateur ne peut pas être supprimé'
            );
        });
    });

    describe('filtre de statut', () => {
        const filterSelect = () => {
            const labelCell = [...element().querySelectorAll('app-table-filters .col-3')].find(
                (cell) => cell.textContent?.trim() === 'Statut'
            );
            const select = labelCell?.nextElementSibling?.querySelector('select');
            if (!select) throw new Error('filtre Statut absent');
            return select;
        };
        const filterButton = (text: string) => {
            const button = [
                ...element().querySelectorAll<HTMLButtonElement>('app-table-filters button')
            ].find((candidate) => candidate.textContent?.trim() === text);
            if (!button) throw new Error(`bouton ${text} absent`);
            return button;
        };

        beforeEach(() => load([ALEX_MARTIN, SAM_LE_BRIS]));

        it('recharge les administrateurs inactifs avec isActive=false', async () => {
            expect([...filterSelect().options].map((option) => option.textContent?.trim())).toEqual(
                ['', 'Actif', 'Inactif']
            );

            const select = filterSelect();
            select.value = 'false';
            select.dispatchEvent(new Event('change'));
            fixture.detectChanges();
            // Pas de settle après le clic : l'application reste instable tant que la requête rechargée attend sa réponse.
            filterButton('Appliquer').click();
            TestBed.tick();

            const request = http.expectOne((req) => req.url === ADMIN_ADMINISTRATORS_URL);
            expect(request.request.params.get('isActive')).toBe('false');
            request.flush({ success: true, data: [SAM_LE_BRIS] });
            await settle();

            expect(cells().map(([firstName]) => firstName)).toEqual(['Sam']);
        });
    });

    it('affiche un message quand il n’y a aucun administrateur', async () => {
        await load([]);
        expect(element().textContent).toContain("Aucun administrateur pour l'instant");
    });

    it('affiche une erreur de chargement', async () => {
        http.expectOne((request) => request.url === ADMIN_ADMINISTRATORS_URL).flush(
            { message: 'Erreur' },
            { status: 500, statusText: 'Server Error' }
        );
        await settle();

        expect(element().querySelector('.alert-danger')?.textContent).toContain(
            'Erreur lors du chargement des administrateurs.'
        );
    });
});

import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
    ADMIN_ADMINISTRATORS_URL,
    ALEX_MARTIN,
    administratorPageProviders,
    settle
} from '../testing';
import type { ConfirmDialogService } from '../../../../shared/confirm-dialog/confirm-dialog';
import { AdministratorForm } from './administrator-form';

const createConfirmDialog = () => ({
    confirm: vi.fn<ConfirmDialogService['confirm']>(async () => true)
});
const createNotifications = () => ({ showSuccess: vi.fn(), showError: vi.fn() });

/** Champs du formulaire, par id de l'input. */
const FIELDS = {
    firstName: 'administrator-first-name',
    lastName: 'administrator-last-name',
    email: 'administrator-email'
} as const;
type Field = keyof typeof FIELDS;

describe('AdministratorForm', () => {
    let http: HttpTestingController;
    let harness: RouterTestingHarness;
    let notifications: ReturnType<typeof createNotifications>;

    beforeEach(async () => {
        notifications = createNotifications();
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    { path: 'admin/administrateurs/nouveau', component: AdministratorForm },
                    { path: 'admin/administrateurs/:id/modifier', component: AdministratorForm },
                    { path: 'admin/administrateurs/:id', children: [] }
                ]),
                ...administratorPageProviders(createConfirmDialog(), notifications)
            ]
        });
        http = TestBed.inject(HttpTestingController);
        harness = await RouterTestingHarness.create();
    });

    afterEach(() => http.verify());

    const element = () => harness.fixture.nativeElement as HTMLElement;
    const control = (name: Field) => {
        const input = element().querySelector<HTMLInputElement>(`#${FIELDS[name]}`);
        if (!input) throw new Error(`champ ${name} absent`);
        return input;
    };
    const isActiveInput = () =>
        element().querySelector<HTMLInputElement>('#administrator-is-active');
    const fill = async (values: Partial<Record<Field, string>>) => {
        for (const name of Object.keys(FIELDS) as Field[]) {
            const value = values[name];
            if (value === undefined) continue;
            const input = control(name);
            input.value = value;
            input.dispatchEvent(new Event('input'));
            await settle();
        }
    };
    const submit = async () => {
        element().querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
        await settle();
    };
    const errorsOf = (name: Field) =>
        control(name).closest('div')?.querySelector('.invalid-feedback')?.textContent ?? '';
    const currentUrl = () => TestBed.inject(Router).url;

    describe('ajout', () => {
        beforeEach(async () => {
            await harness.navigateByUrl('/admin/administrateurs/nouveau');
        });

        it('part d’un administrateur actif, et annonce l’e-mail de définition du mot de passe', () => {
            expect(element().querySelector('h1')?.textContent).toContain('Nouvel administrateur');
            expect(isActiveInput()?.checked).toBe(true);
            expect(element().textContent).toContain('pour définir son mot de passe');
        });

        it('crée l’administrateur puis ouvre sa fiche', async () => {
            await fill({ firstName: 'Alex', lastName: 'Martin', email: 'alex.martin@example.fr' });
            await submit();

            const request = http.expectOne(ADMIN_ADMINISTRATORS_URL);
            expect(request.request.method).toBe('POST');
            expect(request.request.body).toEqual({
                firstName: 'Alex',
                lastName: 'Martin',
                email: 'alex.martin@example.fr',
                isActive: true
            });
            request.flush({ success: true, data: ALEX_MARTIN });
            await settle();

            await vi.waitFor(() =>
                expect(currentUrl()).toBe(`/admin/administrateurs/${ALEX_MARTIN.id}`)
            );
            expect(notifications.showSuccess).toHaveBeenCalledWith('Administrateur créé');
        });

        it("n'appelle pas l'API tant que les champs obligatoires sont vides", async () => {
            await submit();

            http.expectNone(ADMIN_ADMINISTRATORS_URL);
            expect(errorsOf('firstName')).toContain('Le prénom est obligatoire.');
            expect(errorsOf('lastName')).toContain('Le nom est obligatoire.');
            expect(errorsOf('email')).toContain('L’e-mail est obligatoire.');
        });

        it("refuse un nom trop court et un e-mail invalide sans appeler l'API", async () => {
            await fill({ firstName: 'Al', lastName: 'Ma', email: 'alex' });
            await submit();

            http.expectNone(ADMIN_ADMINISTRATORS_URL);
            expect(errorsOf('firstName')).toContain('au moins 3 caractères');
            expect(errorsOf('lastName')).toContain('au moins 3 caractères');
            expect(errorsOf('email')).toContain('n’est pas valide');
        });

        it("affiche le message de l'API sur un e-mail déjà utilisé (409)", async () => {
            await fill({ firstName: 'Alex', lastName: 'Martin', email: 'alex.martin@example.fr' });
            await submit();

            http.expectOne(ADMIN_ADMINISTRATORS_URL).flush(
                { message: 'Un compte existe déjà avec cet e-mail' },
                { status: 409, statusText: 'Conflict' }
            );
            await settle();

            await vi.waitFor(() =>
                expect(element().querySelector('.alert-danger')?.textContent).toContain(
                    'Un compte existe déjà avec cet e-mail'
                )
            );
            expect(currentUrl()).toBe('/admin/administrateurs/nouveau');
        });
    });

    describe('modification', () => {
        beforeEach(async () => {
            await harness.navigateByUrl(`/admin/administrateurs/${ALEX_MARTIN.id}/modifier`);
            http.expectOne(`${ADMIN_ADMINISTRATORS_URL}/${ALEX_MARTIN.id}`).flush({
                success: true,
                data: ALEX_MARTIN
            });
            await settle();
        });

        it('pré-remplit les champs, sans le message sur le mot de passe', () => {
            expect(element().querySelector('h1')?.textContent).toContain(
                'Modifier l’administrateur'
            );
            expect(control('firstName').value).toBe('Alex');
            expect(control('lastName').value).toBe('Martin');
            expect(control('email').value).toBe('alex.martin@example.fr');
            expect(isActiveInput()?.checked).toBe(true);
            expect(element().textContent).not.toContain('pour définir son mot de passe');
        });

        it('désactive l’administrateur avec PATCH, puis ouvre la fiche', async () => {
            isActiveInput()?.click();
            await settle();
            await submit();

            const request = http.expectOne(`${ADMIN_ADMINISTRATORS_URL}/${ALEX_MARTIN.id}`);
            expect(request.request.method).toBe('PATCH');
            expect(request.request.body).toEqual({
                firstName: 'Alex',
                lastName: 'Martin',
                email: 'alex.martin@example.fr',
                isActive: false
            });
            request.flush({ success: true, data: { ...ALEX_MARTIN, isActive: false } });
            await settle();

            await vi.waitFor(() =>
                expect(currentUrl()).toBe(`/admin/administrateurs/${ALEX_MARTIN.id}`)
            );
            expect(notifications.showSuccess).toHaveBeenCalledWith('Administrateur modifié');
        });
    });
});

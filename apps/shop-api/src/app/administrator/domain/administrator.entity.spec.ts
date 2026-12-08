import { DomainValidationError } from '../../shared/domain/errors/domain-validation.error';
import { OwnAccountError } from './errors/own-account.error';
import { Administrator } from './administrator.entity';

const ALEX_ID = '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a';
const OTHER_ADMIN_ID = '2c4e6a8b-1d3f-4a5b-8c7d-9e0f1a2b3c4d';

const alex = () =>
    Administrator.reconstitute(ALEX_ID, {
        email: 'alex.martin@example.fr',
        firstName: 'Alex',
        lastName: 'Martin',
        isActive: true,
        emailVerified: true
    });

describe('Administrator', () => {
    describe('create', () => {
        it('crée un administrateur avec un id, un e-mail normalisé et des noms sans espaces', () => {
            const administrator = Administrator.create({
                email: '  Alex.Martin@Example.FR ',
                firstName: ' Alex ',
                lastName: ' Martin ',
                isActive: true
            });

            expect(administrator.id).toMatch(/^[0-9a-f-]{36}$/);
            expect(administrator.email).toBe('alex.martin@example.fr');
            expect(administrator.firstName).toBe('Alex');
            expect(administrator.lastName).toBe('Martin');
            expect(administrator.isActive).toBe(true);
            expect(administrator.emailVerified).toBe(false);
        });

        it.each([
            ['un prénom vide', { firstName: '  ' }],
            ['un nom vide', { lastName: '' }],
            ['un e-mail invalide', { email: 'alex' }]
        ])('refuse %s', (_case, override) => {
            const props = {
                email: 'alex.martin@example.fr',
                firstName: 'Alex',
                lastName: 'Martin',
                isActive: true
            };
            expect(() => Administrator.create({ ...props, ...override })).toThrow(
                DomainValidationError
            );
        });
    });

    describe('modifications', () => {
        it("renomme et change l'e-mail", () => {
            const administrator = alex();

            administrator.rename('Alexandra', 'Le Bris');
            administrator.changeEmail('Alexandra.LeBris@example.fr');

            expect(administrator.firstName).toBe('Alexandra');
            expect(administrator.lastName).toBe('Le Bris');
            expect(administrator.email).toBe('alexandra.lebris@example.fr');
        });

        it("ne change aucun nom si l'un des deux est vide", () => {
            const administrator = alex();

            expect(() => administrator.rename('Alexandra', ' ')).toThrow(DomainValidationError);
            expect(administrator.firstName).toBe('Alex');
        });

        it("refuse un e-mail invalide sans changer l'actuel", () => {
            const administrator = alex();

            expect(() => administrator.changeEmail('alex')).toThrow(DomainValidationError);
            expect(administrator.email).toBe('alex.martin@example.fr');
        });
    });

    describe('activation et suppression', () => {
        it('est désactivé par un autre administrateur, puis réactivé', () => {
            const administrator = alex();

            administrator.deactivateBy(OTHER_ADMIN_ID);
            expect(administrator.isActive).toBe(false);

            administrator.activate();
            expect(administrator.isActive).toBe(true);
        });

        it('ne peut pas se désactiver lui-même', () => {
            const administrator = alex();

            expect(() => administrator.deactivateBy(ALEX_ID)).toThrow(OwnAccountError);
            expect(administrator.isActive).toBe(true);
        });

        it('peut être supprimé par un autre administrateur, pas par lui-même', () => {
            expect(() => alex().ensureDeletableBy(OTHER_ADMIN_ID)).not.toThrow();
            expect(() => alex().ensureDeletableBy(ALEX_ID)).toThrow(OwnAccountError);
        });
    });
});

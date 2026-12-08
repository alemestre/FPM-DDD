import { InMemoryAdministratorRepository, ALEX_ID, SAM_ID, alex, sam } from './testing';
import { OwnAccountError } from '../../domain/errors/own-account.error';
import { UpdateAdministratorUseCase } from './update-administrator.use-case';
import type { AdministratorInvitation } from '../ports/administrator-invitation';
import { Administrator } from '../../domain/administrator.entity';
import { NotFoundException } from '@nestjs/common';

describe('UpdateAdministratorUseCase', () => {
    let repository: InMemoryAdministratorRepository;
    let invitation: jest.Mocked<AdministratorInvitation>;
    let useCase: UpdateAdministratorUseCase;

    beforeEach(() => {
        repository = new InMemoryAdministratorRepository(alex(), sam());
        invitation = { invite: jest.fn() };
        useCase = new UpdateAdministratorUseCase(repository, invitation);
    });

    it('ne change que les champs présents', async () => {
        const updated = await useCase.execute(ALEX_ID, SAM_ID, { lastName: 'Le Gall' });

        expect(updated.firstName).toBe('Sam');
        expect(updated.lastName).toBe('Le Gall');
        expect(updated.email).toBe('sam.lebris@example.fr');
        expect(updated.isActive).toBe(false);
        expect(repository.administrators.get(SAM_ID)?.lastName).toBe('Le Gall');
    });

    it("change l'e-mail et réactive un autre administrateur", async () => {
        const updated = await useCase.execute(ALEX_ID, SAM_ID, {
            email: 'sam@example.fr',
            isActive: true
        });

        expect(updated.email).toBe('sam@example.fr');
        expect(updated.isActive).toBe(true);
    });

    it('désactive un autre administrateur', async () => {
        await useCase.execute(SAM_ID, ALEX_ID, { isActive: false });

        expect(repository.administrators.get(ALEX_ID)?.isActive).toBe(false);
    });

    it("refuse qu'un administrateur se désactive lui-même, sans rien enregistrer", async () => {
        const save = jest.spyOn(repository, 'save');

        await expect(useCase.execute(ALEX_ID, ALEX_ID, { isActive: false })).rejects.toBeInstanceOf(
            OwnAccountError
        );
        expect(save).not.toHaveBeenCalled();
    });

    it('laisse un administrateur modifier son propre nom', async () => {
        const updated = await useCase.execute(ALEX_ID, ALEX_ID, {
            firstName: 'Alexandra',
            isActive: true
        });

        expect(updated.firstName).toBe('Alexandra');
    });

    it('lève NotFoundException pour un id inconnu', async () => {
        await expect(
            useCase.execute(ALEX_ID, 'unknown', { firstName: 'X' })
        ).rejects.toBeInstanceOf(NotFoundException);
    });

    describe('invitation en attente', () => {
        const LOU_ID = '7a1e2b3c-4d5e-4f60-8a9b-0c1d2e3f4a5b';
        const lou = (isActive = true) =>
            Administrator.reconstitute(LOU_ID, {
                email: 'lou.kerjen@example.fr',
                firstName: 'Lou',
                lastName: 'Kerjean',
                isActive,
                emailVerified: false
            });

        it("renvoie l'invitation à la nouvelle adresse, après l'enregistrement", async () => {
            repository.administrators.set(LOU_ID, lou());
            const save = jest.spyOn(repository, 'save');

            const updated = await useCase.execute(ALEX_ID, LOU_ID, {
                email: 'lou.kerjean@example.fr'
            });

            expect(invitation.invite).toHaveBeenCalledWith(updated);
            expect(updated.email).toBe('lou.kerjean@example.fr');
            expect(save.mock.invocationCallOrder[0]).toBeLessThan(
                invitation.invite.mock.invocationCallOrder[0]
            );
        });

        it.each([
            ["l'e-mail ne change pas", { email: ' Lou.Kerjen@example.fr ' }],
            ['seul le nom change', { lastName: 'Le Kerjean' }]
        ])('ne renvoie rien quand %s', async (_case, input) => {
            repository.administrators.set(LOU_ID, lou());

            await useCase.execute(ALEX_ID, LOU_ID, input);

            expect(invitation.invite).not.toHaveBeenCalled();
        });

        it('ne renvoie rien à un administrateur désactivé : il ne pourrait pas utiliser le lien', async () => {
            repository.administrators.set(LOU_ID, lou(false));

            await useCase.execute(ALEX_ID, LOU_ID, { email: 'lou.kerjean@example.fr' });

            expect(invitation.invite).not.toHaveBeenCalled();
        });

        it('ne renvoie rien à un administrateur qui a déjà choisi son mot de passe', async () => {
            await useCase.execute(ALEX_ID, SAM_ID, { email: 'sam@example.fr', isActive: true });

            expect(invitation.invite).not.toHaveBeenCalled();
        });
    });
});

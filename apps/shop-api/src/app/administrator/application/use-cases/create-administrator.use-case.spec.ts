import { DomainValidationError } from '../../../shared/domain/errors/domain-validation.error';
import { EmailAlreadyUsedError } from '../../../shared/domain/errors/email-already-used.error';
import { CreateAdministratorUseCase } from './create-administrator.use-case';
import type { AdministratorInvitation } from '../ports/administrator-invitation';
import { InMemoryAdministratorRepository } from './testing';

const INPUT = {
    firstName: 'Alex',
    lastName: 'Martin',
    email: 'Alex.Martin@example.fr',
    isActive: true
};

describe('CreateAdministratorUseCase', () => {
    let repository: InMemoryAdministratorRepository;
    let invitation: jest.Mocked<AdministratorInvitation>;
    let useCase: CreateAdministratorUseCase;

    beforeEach(() => {
        repository = new InMemoryAdministratorRepository();
        invitation = { invite: jest.fn() };
        useCase = new CreateAdministratorUseCase(repository, invitation);
    });

    it("enregistre l'administrateur, puis l'invite à choisir son mot de passe", async () => {
        const administrator = await useCase.execute(INPUT);

        expect(administrator.email).toBe('alex.martin@example.fr');
        expect(repository.administrators.get(administrator.id)).toBe(administrator);
        expect(invitation.invite).toHaveBeenCalledWith(administrator);
    });

    it("n'enregistre rien et n'invite pas sur des données invalides", async () => {
        await expect(useCase.execute({ ...INPUT, email: 'alex' })).rejects.toBeInstanceOf(
            DomainValidationError
        );

        expect(repository.administrators.size).toBe(0);
        expect(invitation.invite).not.toHaveBeenCalled();
    });

    it("n'invite pas si l'e-mail est déjà pris", async () => {
        jest.spyOn(repository, 'create').mockRejectedValue(new EmailAlreadyUsedError());

        await expect(useCase.execute(INPUT)).rejects.toBeInstanceOf(EmailAlreadyUsedError);
        expect(invitation.invite).not.toHaveBeenCalled();
    });
});

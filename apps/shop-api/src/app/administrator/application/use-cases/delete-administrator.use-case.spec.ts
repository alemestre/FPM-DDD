import { InMemoryAdministratorRepository, ALEX_ID, SAM_ID, alex, sam } from './testing';
import { OwnAccountError } from '../../domain/errors/own-account.error';
import { DeleteAdministratorUseCase } from './delete-administrator.use-case';
import { NotFoundException } from '@nestjs/common';

describe('DeleteAdministratorUseCase', () => {
    let repository: InMemoryAdministratorRepository;
    let useCase: DeleteAdministratorUseCase;

    beforeEach(() => {
        repository = new InMemoryAdministratorRepository(alex(), sam());
        useCase = new DeleteAdministratorUseCase(repository);
    });

    it('supprime un autre administrateur', async () => {
        await useCase.execute(ALEX_ID, SAM_ID);

        expect(repository.administrators.has(SAM_ID)).toBe(false);
    });

    it("refuse qu'un administrateur se supprime lui-même", async () => {
        await expect(useCase.execute(ALEX_ID, ALEX_ID)).rejects.toBeInstanceOf(OwnAccountError);
        expect(repository.administrators.has(ALEX_ID)).toBe(true);
    });

    it('lève NotFoundException pour un id inconnu', async () => {
        await expect(useCase.execute(ALEX_ID, 'unknown')).rejects.toBeInstanceOf(NotFoundException);
    });
});

import { InMemoryAdministratorRepository, ALEX_ID, SAM_ID, alex } from './testing';
import { GetAdministratorUseCase } from './get-administrator.use-case';
import { NotFoundException } from '@nestjs/common';

describe('GetAdministratorUseCase', () => {
    const useCase = new GetAdministratorUseCase(new InMemoryAdministratorRepository(alex()));

    it("renvoie l'administrateur", async () => {
        expect((await useCase.execute(ALEX_ID)).email).toBe('alex.martin@example.fr');
    });

    it('lève NotFoundException pour un id inconnu', async () => {
        await expect(useCase.execute(SAM_ID)).rejects.toBeInstanceOf(NotFoundException);
    });
});

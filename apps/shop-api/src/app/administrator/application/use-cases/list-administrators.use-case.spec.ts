import { InMemoryAdministratorRepository, alex, sam } from './testing';
import { ListAdministratorsUseCase } from './list-administrators.use-case';

describe('ListAdministratorsUseCase', () => {
    const useCase = new ListAdministratorsUseCase(
        new InMemoryAdministratorRepository(alex(), sam())
    );

    it('liste tous les administrateurs sans filtre', async () => {
        expect((await useCase.execute()).map(({ firstName }) => firstName)).toEqual([
            'Alex',
            'Sam'
        ]);
    });

    it.each([
        [true, ['Alex']],
        [false, ['Sam']]
    ])('filtre sur isActive=%p', async (isActive, names) => {
        expect((await useCase.execute({ isActive })).map(({ firstName }) => firstName)).toEqual(
            names
        );
    });
});

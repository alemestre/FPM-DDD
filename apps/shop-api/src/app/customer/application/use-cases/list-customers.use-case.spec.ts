import { PostalAddress } from '../../../shared/domain/value-objects/postal-address.value-object';
import { CustomerRepository } from '../../domain/customer.repository';
import { ListCustomersUseCase } from './list-customers.use-case';
import { Customer } from '../../domain/customer.entity';

const CUSTOMER = Customer.reconstitute(
    '3f0c9a52-8a6e-4c1b-9d57-2b1e7f4a6c10',
    'marie@example.fr',
    'Marie',
    'Durand',
    '+33612345678',
    PostalAddress.create({ line1: '1 rue des Lilas', postalCode: '29000', city: 'Quimper' }),
    true
);

describe('ListCustomersUseCase', () => {
    let repository: jest.Mocked<CustomerRepository>;
    let useCase: ListCustomersUseCase;

    beforeEach(() => {
        repository = {
            findById: jest.fn(),
            findAll: jest.fn().mockResolvedValue([CUSTOMER]),
            save: jest.fn()
        };
        useCase = new ListCustomersUseCase(repository);
    });

    it.each([
        { emailVerified: true },
        { emailVerified: false },
        { isActive: false },
        { emailVerified: true, isActive: true },
        {}
    ])('transmet le filtre %j au repository', async (filter) => {
        await expect(useCase.execute(filter)).resolves.toEqual([CUSTOMER]);
        expect(repository.findAll).toHaveBeenCalledWith(filter);
    });

    it('liste tous les clients sans filtre', async () => {
        await useCase.execute();

        expect(repository.findAll).toHaveBeenCalledWith({});
    });
});

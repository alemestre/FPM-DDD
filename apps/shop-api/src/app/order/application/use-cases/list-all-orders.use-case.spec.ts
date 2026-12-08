import type { OrderRepository } from '../../domain/order.repository';
import type { Order } from '../../domain/order.entity';
import { ListAllOrdersUseCase } from './list-all-orders.use-case';

describe('ListAllOrdersUseCase', () => {
    let repository: jest.Mocked<OrderRepository>;
    let useCase: ListAllOrdersUseCase;

    beforeEach(() => {
        repository = {
            save: jest.fn(),
            findByCustomerId: jest.fn(),
            findAll: jest.fn(),
            update: jest.fn(),
            findById: jest.fn(),
            findOrderableProducts: jest.fn(),
            findCustomerContact: jest.fn(),
            findAdministratorRecipients: jest.fn()
        };
        useCase = new ListAllOrdersUseCase(repository);
    });

    it('renvoie toutes les commandes', async () => {
        const orders: Order[] = [];
        repository.findAll.mockResolvedValue(orders);

        await expect(useCase.execute()).resolves.toBe(orders);
        expect(repository.findAll).toHaveBeenCalledWith(undefined);
    });

    it('transmet les statuts demandés au dépôt', async () => {
        repository.findAll.mockResolvedValue([]);

        await useCase.execute(['PENDING']);

        expect(repository.findAll).toHaveBeenCalledWith(['PENDING']);
    });
});

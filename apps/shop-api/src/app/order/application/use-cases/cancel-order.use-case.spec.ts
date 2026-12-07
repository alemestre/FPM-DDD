import { InMemoryOrderRepository, ORDER_ID, UNKNOWN_ORDER_ID, orderWithStatus } from './testing';
import { OrderStatusTransitionError } from '../../domain/order-status-transition.error';
import { CancelOrderUseCase } from './cancel-order.use-case';
import { NotFoundException } from '@nestjs/common';

jest.mock('uuid', () => ({ v4: jest.fn(), validate: jest.fn(() => true) }));

describe('CancelOrderUseCase', () => {
    let repository: InMemoryOrderRepository;
    let useCase: CancelOrderUseCase;

    beforeEach(() => {
        repository = new InMemoryOrderRepository();
        useCase = new CancelOrderUseCase(repository);
    });

    it("annule une commande pas encore retirée et l'enregistre", async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('READY'));

        const order = await useCase.execute(ORDER_ID);

        expect(order.status).toBe('CANCELLED');
        expect(repository.updated).toEqual([order]);
    });

    it('refuse une commande au statut COMPLETED sans rien enregistrer', async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('COMPLETED'));

        await expect(useCase.execute(ORDER_ID)).rejects.toBeInstanceOf(OrderStatusTransitionError);
        expect(repository.updated).toEqual([]);
    });

    it("lève NotFoundException si la commande n'existe pas", async () => {
        await expect(useCase.execute(UNKNOWN_ORDER_ID)).rejects.toBeInstanceOf(NotFoundException);
    });
});

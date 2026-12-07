import { InMemoryOrderRepository, ORDER_ID, UNKNOWN_ORDER_ID, orderWithStatus } from './testing';
import { OrderStatusTransitionError } from '../../domain/order-status-transition.error';
import { ConfirmOrderUseCase } from './confirm-order.use-case';
import { NotFoundException } from '@nestjs/common';

jest.mock('uuid', () => ({ v4: jest.fn(), validate: jest.fn(() => true) }));

describe('ConfirmOrderUseCase', () => {
    let repository: InMemoryOrderRepository;
    let useCase: ConfirmOrderUseCase;

    beforeEach(() => {
        repository = new InMemoryOrderRepository();
        useCase = new ConfirmOrderUseCase(repository);
    });

    it("valide la commande en attente et l'enregistre", async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('PENDING'));

        const order = await useCase.execute(ORDER_ID);

        expect(order.status).toBe('PREPARING');
        expect(repository.updated).toEqual([order]);
    });

    it('refuse une commande au statut READY sans rien enregistrer', async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('READY'));

        await expect(useCase.execute(ORDER_ID)).rejects.toBeInstanceOf(OrderStatusTransitionError);
        expect(repository.updated).toEqual([]);
    });

    it("lève NotFoundException si la commande n'existe pas", async () => {
        await expect(useCase.execute(UNKNOWN_ORDER_ID)).rejects.toBeInstanceOf(NotFoundException);
    });
});

import { InMemoryOrderRepository, ORDER_ID, UNKNOWN_ORDER_ID, orderWithStatus } from './testing';
import { OrderStatusTransitionError } from '../../domain/order-status-transition.error';
import { MarkOrderReadyUseCase } from './mark-order-ready.use-case';
import { NotFoundException } from '@nestjs/common';

jest.mock('uuid', () => ({ v4: jest.fn(), validate: jest.fn(() => true) }));

describe('MarkOrderReadyUseCase', () => {
    let repository: InMemoryOrderRepository;
    let useCase: MarkOrderReadyUseCase;

    beforeEach(() => {
        repository = new InMemoryOrderRepository();
        useCase = new MarkOrderReadyUseCase(repository);
    });

    it("marque prête la commande en préparation et l'enregistre", async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('PREPARING'));

        const order = await useCase.execute(ORDER_ID);

        expect(order.status).toBe('READY');
        expect(repository.updated).toEqual([order]);
    });

    it('refuse une commande au statut PENDING sans rien enregistrer', async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('PENDING'));

        await expect(useCase.execute(ORDER_ID)).rejects.toBeInstanceOf(OrderStatusTransitionError);
        expect(repository.updated).toEqual([]);
    });

    it("lève NotFoundException si la commande n'existe pas", async () => {
        await expect(useCase.execute(UNKNOWN_ORDER_ID)).rejects.toBeInstanceOf(NotFoundException);
    });
});

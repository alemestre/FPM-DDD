import { InMemoryOrderRepository, ORDER_ID, UNKNOWN_ORDER_ID, orderWithStatus } from './testing';
import { OrderStatusTransitionError } from '../../domain/order-status-transition.error';
import { MarkOrderPickedUpUseCase } from './mark-order-picked-up.use-case';
import { NotFoundException } from '@nestjs/common';

jest.mock('uuid', () => ({ v4: jest.fn(), validate: jest.fn(() => true) }));

describe('MarkOrderPickedUpUseCase', () => {
    let repository: InMemoryOrderRepository;
    let useCase: MarkOrderPickedUpUseCase;

    beforeEach(() => {
        repository = new InMemoryOrderRepository();
        useCase = new MarkOrderPickedUpUseCase(repository);
    });

    it("marque retirée la commande prête et l'enregistre", async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('READY'));

        const order = await useCase.execute(ORDER_ID);

        expect(order.status).toBe('COMPLETED');
        expect(repository.updated).toEqual([order]);
    });

    it('refuse une commande au statut PREPARING sans rien enregistrer', async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('PREPARING'));

        await expect(useCase.execute(ORDER_ID)).rejects.toBeInstanceOf(OrderStatusTransitionError);
        expect(repository.updated).toEqual([]);
    });

    it("lève NotFoundException si la commande n'existe pas", async () => {
        await expect(useCase.execute(UNKNOWN_ORDER_ID)).rejects.toBeInstanceOf(NotFoundException);
    });
});

import {
    FLOUR_ID,
    HONEY_ID,
    InMemoryOrderRepository,
    ORDER_ID,
    UNKNOWN_ORDER_ID,
    orderWithStatus,
} from './testing';
import { DomainValidationError } from '../../../shared/domain/errors/domain-validation.error';
import { OrderStatusTransitionError } from '../../domain/order-status-transition.error';
import { AdjustOrderLineUseCase } from './adjust-order-line.use-case';
import { NotFoundException } from '@nestjs/common';

jest.mock('uuid', () => ({ v4: jest.fn(), validate: jest.fn(() => true) }));

describe('AdjustOrderLineUseCase', () => {
    let repository: InMemoryOrderRepository;
    let useCase: AdjustOrderLineUseCase;

    beforeEach(() => {
        repository = new InMemoryOrderRepository();
        useCase = new AdjustOrderLineUseCase(repository);
    });

    it.each(['PENDING', 'PREPARING'] as const)(
        "ajuste la quantité confirmée d'une commande %s et l'enregistre",
        async (status) => {
            repository.orders.set(ORDER_ID, orderWithStatus(status));

            const order = await useCase.execute(ORDER_ID, FLOUR_ID, 1);

            expect(order.lines.find((line) => line.productId === FLOUR_ID)?.confirmedQuantity).toBe(
                1,
            );
            expect(order.isModified).toBe(true);
            expect(repository.updated).toEqual([order]);
        },
    );

    it('retire un produit avec une quantité de 0, la ligne reste', async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('PENDING'));

        const order = await useCase.execute(ORDER_ID, HONEY_ID, 0);

        expect(order.lines.find((line) => line.productId === HONEY_ID)?.confirmedQuantity).toBe(0);
    });

    it('refuse une commande déjà prête sans rien enregistrer', async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('READY'));

        await expect(useCase.execute(ORDER_ID, FLOUR_ID, 1)).rejects.toBeInstanceOf(
            OrderStatusTransitionError,
        );
        expect(repository.updated).toEqual([]);
    });

    it('refuse une quantité supérieure à celle commandée sans rien enregistrer', async () => {
        repository.orders.set(ORDER_ID, orderWithStatus('PENDING'));

        await expect(useCase.execute(ORDER_ID, FLOUR_ID, 4)).rejects.toBeInstanceOf(
            DomainValidationError,
        );
        expect(repository.updated).toEqual([]);
    });

    it("lève NotFoundException si la commande n'existe pas", async () => {
        await expect(useCase.execute(UNKNOWN_ORDER_ID, FLOUR_ID, 1)).rejects.toBeInstanceOf(
            NotFoundException,
        );
    });
});

import { OrderRepository } from '../../domain/order.repository';
import type { Order } from '../../domain/order.entity';
import { Inject, NotFoundException } from '@nestjs/common';

export class ConfirmOrderUseCase {
    constructor(@Inject(OrderRepository) private readonly repository: OrderRepository) {}

    /**
     * Validates a pending order: the shop starts preparing it, with the quantities adjusted so far.
     *
     * @throws {NotFoundException} If the order does not exist.
     * @throws {OrderStatusTransitionError} Unless the order is PENDING.
     */
    async execute(orderId: string): Promise<Order> {
        const order = await this.repository.findById(orderId);
        if (!order) {
            throw new NotFoundException(`Commande ${orderId} introuvable`);
        }

        order.confirm();
        await this.repository.update(order);
        return order;
    }
}

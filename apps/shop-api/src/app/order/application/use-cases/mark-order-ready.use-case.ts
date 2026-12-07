import { OrderRepository } from '../../domain/order.repository';
import type { Order } from '../../domain/order.entity';
import { Inject, NotFoundException } from '@nestjs/common';

export class MarkOrderReadyUseCase {
    constructor(@Inject(OrderRepository) private readonly repository: OrderRepository) {}

    /**
     * Marks a prepared order as waiting for the customer at the shop.
     *
     * @throws {NotFoundException} If the order does not exist.
     * @throws {OrderStatusTransitionError} Unless the order is PREPARING.
     */
    async execute(orderId: string): Promise<Order> {
        const order = await this.repository.findById(orderId);
        if (!order) {
            throw new NotFoundException(`Commande ${orderId} introuvable`);
        }

        order.markReady();
        await this.repository.update(order);
        return order;
    }
}

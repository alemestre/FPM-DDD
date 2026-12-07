import { OrderRepository } from '../../domain/order.repository';
import type { Order } from '../../domain/order.entity';
import { Inject, NotFoundException } from '@nestjs/common';

export class MarkOrderPickedUpUseCase {
    constructor(@Inject(OrderRepository) private readonly repository: OrderRepository) {}

    /**
     * Marks a ready order as picked up by the customer.
     *
     * @throws {NotFoundException} If the order does not exist.
     * @throws {OrderStatusTransitionError} Unless the order is READY.
     */
    async execute(orderId: string): Promise<Order> {
        const order = await this.repository.findById(orderId);
        if (!order) {
            throw new NotFoundException(`Commande ${orderId} introuvable`);
        }

        order.markPickedUp();
        await this.repository.update(order);
        return order;
    }
}

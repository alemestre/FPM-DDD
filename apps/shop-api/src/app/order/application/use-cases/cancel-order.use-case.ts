import { OrderRepository } from '../../domain/order.repository';
import type { Order } from '../../domain/order.entity';
import { Inject, NotFoundException } from '@nestjs/common';

export class CancelOrderUseCase {
    constructor(@Inject(OrderRepository) private readonly repository: OrderRepository) {}

    /**
     * Cancels an order before it is picked up, including when the customer never comes.
     *
     * @throws {NotFoundException} If the order does not exist.
     * @throws {OrderStatusTransitionError} If the order is already picked up or cancelled.
     */
    async execute(orderId: string): Promise<Order> {
        const order = await this.repository.findById(orderId);
        if (!order) {
            throw new NotFoundException(`Commande ${orderId} introuvable`);
        }

        order.cancel();
        await this.repository.update(order);
        return order;
    }
}

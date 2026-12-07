import { OrderRepository } from '../../domain/order.repository';
import type { Order } from '../../domain/order.entity';
import { Inject, NotFoundException } from '@nestjs/common';

export class AdjustOrderLineUseCase {
    constructor(@Inject(OrderRepository) private readonly repository: OrderRepository) {}

    /**
     * Sets the quantity the shop keeps for one product of the order; 0 removes it, the line stays.
     *
     * @throws {NotFoundException} If the order does not exist.
     * @throws {OrderStatusTransitionError} Once the order is ready, picked up or cancelled.
     * @throws {DomainValidationError} For a product not in the order, a quantity above the
     * ordered one, or when it would remove the last product.
     */
    async execute(orderId: string, productId: string, confirmedQuantity: number): Promise<Order> {
        const order = await this.repository.findById(orderId);
        if (!order) {
            throw new NotFoundException(`Commande ${orderId} introuvable`);
        }

        order.adjustLineQuantity(productId, confirmedQuantity);
        await this.repository.update(order);
        return order;
    }
}

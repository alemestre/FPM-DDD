import { OrderRepository } from '../../domain/order.repository';
import type { Order } from '../../domain/order.entity';
import { Inject, NotFoundException } from '@nestjs/common';

export class GetOrderByIdUseCase {
    constructor(@Inject(OrderRepository) private readonly repository: OrderRepository) {}

    /**
     * Reads any order, with its lines, for the admin area: unlike GetOrderUseCase,
     * it does not check who placed it.
     *
     * @throws {NotFoundException} If the order does not exist.
     */
    async execute(orderId: string): Promise<Order> {
        const order = await this.repository.findById(orderId);
        if (!order) {
            throw new NotFoundException(`Commande ${orderId} introuvable`);
        }
        return order;
    }
}

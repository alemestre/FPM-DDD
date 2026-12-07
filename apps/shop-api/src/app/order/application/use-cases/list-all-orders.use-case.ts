import { OrderRepository } from '../../domain/order.repository';
import type { OrderStatus } from '../../domain/order-status';
import type { Order } from '../../domain/order.entity';
import { Inject } from '@nestjs/common';

export class ListAllOrdersUseCase {
    constructor(@Inject(OrderRepository) private readonly repository: OrderRepository) {}

    /**
     * Lists every order for the admin area, newest first, guest orders included.
     *
     * @param statuses Keeps only the orders in one of these statuses; all statuses when omitted.
     */
    execute(statuses?: readonly OrderStatus[]): Promise<Order[]> {
        return this.repository.findAll(statuses);
    }
}

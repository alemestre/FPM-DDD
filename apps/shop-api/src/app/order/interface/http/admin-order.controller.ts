import { ListAllOrdersUseCase } from '../../application/use-cases/list-all-orders.use-case';
import { GetOrderByIdUseCase } from '../../application/use-cases/get-order-by-id.use-case';
import { OnlyAdmin } from '../../../auth/interface/http/only-admin.decorator';
import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ListOrdersQueryDto } from './dto/list-orders-query.dto';
import { toOrderResponse } from './order.response.mapper';
import type { OrderResponseDto } from '@fpm/contracts';

/**
 * Orders of every customer and guest, for the admin area. Every route requires an admin
 * session: 401 without a valid session, 403 for a non-admin account.
 * No POST: orders are placed by customers. No DELETE: an order is cancelled, never deleted.
 */
@Controller('admin/orders')
@OnlyAdmin()
export class AdminOrderController {
    constructor(
        private readonly listAllOrders: ListAllOrdersUseCase,
        private readonly getOrderById: GetOrderByIdUseCase,
    ) {}

    /**
     * Every order, newest first, optionally filtered by status
     * (`?status=PENDING&status=PREPARING`): 400 for an unknown status.
     */
    @Get()
    async findAll(@Query() { status }: ListOrdersQueryDto): Promise<OrderResponseDto[]> {
        const orders = await this.listAllOrders.execute(status);
        return orders.map(toOrderResponse);
    }

    /** One order, whoever placed it: 400 for an id that is not a UUID, 404 if it does not exist. */
    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponseDto> {
        return toOrderResponse(await this.getOrderById.execute(id));
    }
}

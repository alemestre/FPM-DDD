import { ListAllOrdersUseCase } from '../../application/use-cases/list-all-orders.use-case';
import { GetOrderByIdUseCase } from '../../application/use-cases/get-order-by-id.use-case';
import { ConfirmOrderUseCase } from '../../application/use-cases/confirm-order.use-case';
import { MarkOrderReadyUseCase } from '../../application/use-cases/mark-order-ready.use-case';
import { MarkOrderPickedUpUseCase } from '../../application/use-cases/mark-order-picked-up.use-case';
import { CancelOrderUseCase } from '../../application/use-cases/cancel-order.use-case';
import { AdjustOrderLineUseCase } from '../../application/use-cases/adjust-order-line.use-case';
import { OrderStatusTransitionErrorFilter } from './error/order-status-transition-error.filter';
import { OnlyAdmin } from '../../../auth/interface/http/only-admin.decorator';
import {
    Body,
    Controller,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    UseFilters,
} from '@nestjs/common';
import { AdjustOrderLineDto } from './dto/adjust-order-line.dto';
import { ListOrdersQueryDto } from './dto/list-orders-query.dto';
import { toOrderResponse } from './order.response.mapper';
import type { OrderResponseDto } from '@fpm/contracts';

/**
 * Orders of every customer and guest, for the admin area. Every route requires an admin
 * session: 401 without a valid session, 403 for a non-admin account.
 * No creation: orders are placed by customers. No DELETE: an order is cancelled, never deleted.
 *
 * The life cycle has one route per action, each calling the matching method of the Order aggregate,
 * which checks the transition: 409 when the order is not in the right status.
 */
@Controller('admin/orders')
@OnlyAdmin()
@UseFilters(OrderStatusTransitionErrorFilter)
export class AdminOrderController {
    constructor(
        private readonly listAllOrders: ListAllOrdersUseCase,
        private readonly getOrderById: GetOrderByIdUseCase,
        private readonly confirmOrder: ConfirmOrderUseCase,
        private readonly markOrderReady: MarkOrderReadyUseCase,
        private readonly markOrderPickedUp: MarkOrderPickedUpUseCase,
        private readonly cancelOrder: CancelOrderUseCase,
        private readonly adjustOrderLine: AdjustOrderLineUseCase,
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

    /** PENDING → PREPARING. */
    @Post(':id/confirm')
    @HttpCode(HttpStatus.OK)
    async confirm(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponseDto> {
        return toOrderResponse(await this.confirmOrder.execute(id));
    }

    /** PREPARING → READY. */
    @Post(':id/ready')
    @HttpCode(HttpStatus.OK)
    async markReady(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponseDto> {
        return toOrderResponse(await this.markOrderReady.execute(id));
    }

    /** READY → COMPLETED. */
    @Post(':id/pickup')
    @HttpCode(HttpStatus.OK)
    async markPickedUp(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponseDto> {
        return toOrderResponse(await this.markOrderPickedUp.execute(id));
    }

    /** Any status before COMPLETED → CANCELLED. */
    @Post(':id/cancel')
    @HttpCode(HttpStatus.OK)
    async cancel(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponseDto> {
        return toOrderResponse(await this.cancelOrder.execute(id));
    }

    /**
     * Quantity kept for one product, while the order is PENDING or PREPARING; 0 removes it.
     * 400 for a product not in the order, a quantity above the ordered one, or removing the last product.
     */
    @Patch(':id/lines/:productId')
    async adjustLine(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('productId', ParseUUIDPipe) productId: string,
        @Body() { confirmedQuantity }: AdjustOrderLineDto,
    ): Promise<OrderResponseDto> {
        return toOrderResponse(
            await this.adjustOrderLine.execute(id, productId, confirmedQuantity),
        );
    }
}

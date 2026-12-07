import { OrderStatusTransitionError } from '../../../domain/order-status-transition.error';
import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';

/**
 * Maps an action that does not fit the order's current status (preparing a cancelled
 * order, changing a ready one, …) to HTTP 409: the request is valid, the order is not in the right state.
 */
@Catch(OrderStatusTransitionError)
export class OrderStatusTransitionErrorFilter implements ExceptionFilter<OrderStatusTransitionError> {
    catch(error: OrderStatusTransitionError, host: ArgumentsHost): void {
        const response = host.switchToHttp().getResponse<Response>();

        response.status(HttpStatus.CONFLICT).json({
            statusCode: HttpStatus.CONFLICT,
            error: 'Conflict',
            message: error.message,
        });
    }
}

import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { OwnAccountError } from '../../../domain/errors/own-account.error';
import type { Response } from 'express';

/** Maps an attempt to delete or deactivate one's own administrator account to HTTP 409. */
@Catch(OwnAccountError)
export class OwnAccountErrorFilter implements ExceptionFilter<OwnAccountError> {
    catch(error: OwnAccountError, host: ArgumentsHost): void {
        const response = host.switchToHttp().getResponse<Response>();

        response.status(HttpStatus.CONFLICT).json({
            statusCode: HttpStatus.CONFLICT,
            error: 'Conflict',
            message: error.message
        });
    }
}

import { GetCustomerProfileUseCase } from '../../application/use-cases/get-customer-profile.use-case';
import { ListCustomersUseCase } from '../../application/use-cases/list-customers.use-case';
import { OnlyAdmin } from '../../../auth/interface/http/only-admin.decorator';
import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { toAdminCustomerResponse } from './admin-customer.response.mapper';
import { ListCustomersQueryDto } from './dto/list-customers.query.dto';
import type { AdminCustomerResponseDto } from '@fpm/contracts';

/**
 * Customers seen by the admin, read-only: customers register and edit their profile themselves.
 * `?emailVerified=true|false` filters the list; without it, every customer is listed.
 */
@Controller('admin/customers')
@OnlyAdmin()
export class AdminCustomerController {
    constructor(
        private readonly listCustomers: ListCustomersUseCase,
        private readonly getCustomerProfile: GetCustomerProfileUseCase
    ) {}

    @Get()
    async findAll(@Query() query: ListCustomersQueryDto): Promise<AdminCustomerResponseDto[]> {
        const customers = await this.listCustomers.execute(query);
        return customers.map(toAdminCustomerResponse);
    }

    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<AdminCustomerResponseDto> {
        return toAdminCustomerResponse(await this.getCustomerProfile.execute(id));
    }
}

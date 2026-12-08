import { CustomerRepository, type CustomerListFilter } from '../../domain/customer.repository';
import type { Customer } from '../../domain/customer.entity';
import { Inject } from '@nestjs/common';

/** Lists the customers for the admin, filtered on email verification and account activation. */
export class ListCustomersUseCase {
    constructor(@Inject(CustomerRepository) private readonly repository: CustomerRepository) {}

    execute(filter: CustomerListFilter = {}): Promise<Customer[]> {
        return this.repository.findAll(filter);
    }
}

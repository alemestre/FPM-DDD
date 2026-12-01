import { CustomerRepository, type CustomerListFilter } from "../../domain/customer.repository";
import type { Customer } from "../../domain/customer.entity";
import { Inject } from "@nestjs/common";

/** Lists the customers for the admin: verified, pending verification, or all of them. */
export class ListCustomersUseCase {
  constructor(@Inject(CustomerRepository) private readonly repository: CustomerRepository) {}

  execute(filter: CustomerListFilter = {}): Promise<Customer[]> {
    return this.repository.findAll(filter);
  }
}

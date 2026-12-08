import {
    AdministratorRepository,
    type AdministratorListFilter
} from '../../domain/administrator.repository';
import type { Administrator } from '../../domain/administrator.entity';
import { Inject } from '@nestjs/common';

/** Lists the administrators, filtered on account activation. */
export class ListAdministratorsUseCase {
    constructor(
        @Inject(AdministratorRepository) private readonly repository: AdministratorRepository
    ) {}

    execute(filter: AdministratorListFilter = {}): Promise<Administrator[]> {
        return this.repository.findAll(filter);
    }
}

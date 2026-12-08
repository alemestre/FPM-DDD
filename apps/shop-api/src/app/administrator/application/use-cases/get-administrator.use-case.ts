import { AdministratorRepository } from '../../domain/administrator.repository';
import type { Administrator } from '../../domain/administrator.entity';
import { Inject, NotFoundException } from '@nestjs/common';

/** Loads an administrator. Unknown ids and non-admin accounts get a 404. */
export class GetAdministratorUseCase {
    constructor(
        @Inject(AdministratorRepository) private readonly repository: AdministratorRepository
    ) {}

    async execute(id: string): Promise<Administrator> {
        const administrator = await this.repository.findById(id);

        if (!administrator) {
            throw new NotFoundException();
        }

        return administrator;
    }
}

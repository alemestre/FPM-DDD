import { AdministratorRepository } from '../../domain/administrator.repository';
import { Inject, NotFoundException } from '@nestjs/common';

/** Deletes an administrator account. An administrator cannot delete their own account (OwnAccountError). */
export class DeleteAdministratorUseCase {
    constructor(
        @Inject(AdministratorRepository) private readonly repository: AdministratorRepository
    ) {}

    /** @param actorId Id of the signed-in admin who deletes. */
    async execute(actorId: string, id: string): Promise<void> {
        const administrator = await this.repository.findById(id);
        if (!administrator) {
            throw new NotFoundException();
        }

        administrator.ensureDeletableBy(actorId);
        await this.repository.delete(id);
    }
}

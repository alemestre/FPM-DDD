import { AdministratorRepository } from '../../domain/administrator.repository';
import type { CreateAdministratorInput } from '../create-administrator.input';
import { AdministratorInvitation } from '../ports/administrator-invitation';
import { Administrator } from '../../domain/administrator.entity';
import { Inject } from '@nestjs/common';

/** Creates an administrator account without password, then emails them the link to choose it. */
export class CreateAdministratorUseCase {
    constructor(
        @Inject(AdministratorRepository) private readonly repository: AdministratorRepository,
        @Inject(AdministratorInvitation) private readonly invitation: AdministratorInvitation
    ) {}

    async execute(input: CreateAdministratorInput): Promise<Administrator> {
        const administrator = Administrator.create(input);

        await this.repository.create(administrator);
        await this.invitation.invite(administrator);

        return administrator;
    }
}

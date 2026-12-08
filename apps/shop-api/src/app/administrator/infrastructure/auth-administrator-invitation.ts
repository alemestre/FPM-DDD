import { SendPasswordSetupLinkUseCase } from '../../auth/application/use-cases/send-password-setup-link.use-case';
import { AdministratorInvitation } from '../application/ports/administrator-invitation';
import type { Administrator } from '../domain/administrator.entity';
import { Injectable } from '@nestjs/common';

/** Invitation through the auth context, which owns passwords, their tokens and their emails. */
@Injectable()
export class AuthAdministratorInvitation implements AdministratorInvitation {
    constructor(private readonly sendPasswordSetupLink: SendPasswordSetupLinkUseCase) {}

    invite(administrator: Administrator): Promise<void> {
        return this.sendPasswordSetupLink.execute(administrator.id);
    }
}

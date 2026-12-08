import { AdministratorRepository } from '../../domain/administrator.repository';
import type { UpdateAdministratorInput } from '../update-administrator.input';
import type { Administrator } from '../../domain/administrator.entity';
import { Inject, NotFoundException } from '@nestjs/common';
import { AdministratorInvitation } from '../ports/administrator-invitation';

/**
 * Updates an administrator: only the fields present change.
 * An administrator cannot deactivate their own account (OwnAccountError).
 * When the email of an active administrator whose invitation is pending changes, the invitation is sent
 * again to the new address (the link sent to the previous one stops working).
 */
export class UpdateAdministratorUseCase {
    constructor(
        @Inject(AdministratorRepository) private readonly repository: AdministratorRepository,
        @Inject(AdministratorInvitation) private readonly invitation: AdministratorInvitation
    ) {}

    /** @param actorId Id of the signed-in admin who makes the change.
     * @param id
     * @param input
     */
    async execute(
        actorId: string,
        id: string,
        input: UpdateAdministratorInput
    ): Promise<Administrator> {
        const administrator = await this.repository.findById(id);
        if (!administrator) {
            throw new NotFoundException();
        }

        const previousEmail = administrator.email;
        const { firstName, lastName, email, isActive } = input;
        if (firstName !== undefined || lastName !== undefined) {
            administrator.rename(
                firstName ?? administrator.firstName,
                lastName ?? administrator.lastName
            );
        }
        if (email !== undefined) administrator.changeEmail(email);
        if (isActive === true) administrator.activate();
        if (isActive === false) administrator.deactivateBy(actorId);

        await this.repository.save(administrator);

        // A deactivated account could not use the link: it gets one when it is reactivated with a new address.
        const isInvitationToResend =
            administrator.email !== previousEmail &&
            !administrator.emailVerified &&
            administrator.isActive;
        if (isInvitationToResend) {
            await this.invitation.invite(administrator);
        }

        return administrator;
    }
}

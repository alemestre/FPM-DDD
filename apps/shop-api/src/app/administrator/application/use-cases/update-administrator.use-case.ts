import { AdministratorRepository } from "../../domain/administrator.repository";
import type { UpdateAdministratorInput } from "../update-administrator.input";
import type { Administrator } from "../../domain/administrator.entity";
import { Inject, NotFoundException } from "@nestjs/common";

/**
 * Updates an administrator: only the fields present change.
 * An administrator cannot deactivate their own account (OwnAccountError).
 */
export class UpdateAdministratorUseCase {
  constructor(@Inject(AdministratorRepository) private readonly repository: AdministratorRepository) {}

  /** @param actorId Id of the signed-in admin who makes the change.
   * @param id
   * @param input
   */
  async execute(actorId: string, id: string, input: UpdateAdministratorInput): Promise<Administrator> {
    const administrator = await this.repository.findById(id);
    if (!administrator) {
      throw new NotFoundException();
    }

    const { firstName, lastName, email, isActive } = input;
    if (firstName !== undefined || lastName !== undefined) {
      administrator.rename(firstName ?? administrator.firstName, lastName ?? administrator.lastName);
    }
    if (email !== undefined) administrator.changeEmail(email);
    if (isActive === true) administrator.activate();
    if (isActive === false) administrator.deactivateBy(actorId);

    await this.repository.save(administrator);
    return administrator;
  }
}

import { DomainValidationError } from "../../shared/domain/errors/domain-validation.error";
import { Email } from "../../shared/domain/value-objects/email.value-object";
import { OwnAccountError } from "./errors/own-account.error";
import { randomUUID } from "node:crypto";

export interface AdministratorProps {
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly isActive: boolean;
}

/**
 * Account of a shop administrator, managed by the other admins.
 * Its password and session belong to the auth context: a new administrator chooses
 * their password with the link they receive by email.
 */
export class Administrator {
  private constructor(
    public readonly id: string,
    private _email: Email,
    private _firstName: string,
    private _lastName: string,
    private _isActive: boolean
  ) {}

  static create({ email, firstName, lastName, isActive }: AdministratorProps): Administrator {
    return new Administrator(
      randomUUID(),
      Email.create(email),
      Administrator.personName(firstName, "prénom"),
      Administrator.personName(lastName, "nom"),
      isActive
    );
  }

  static reconstitute(id: string, { email, firstName, lastName, isActive }: AdministratorProps): Administrator {
    return new Administrator(id, Email.create(email), firstName, lastName, isActive);
  }

  private static personName(raw: string, label: string): string {
    const value = raw?.trim() ?? "";
    if (!value) {
      throw new DomainValidationError(`Le ${label} est obligatoire`);
    }
    return value;
  }

  /** Both names are validated before either is changed. */
  rename(firstName: string, lastName: string): void {
    const validFirstName = Administrator.personName(firstName, "prénom");
    const validLastName = Administrator.personName(lastName, "nom");
    this._firstName = validFirstName;
    this._lastName = validLastName;
  }

  changeEmail(email: string): void {
    this._email = Email.create(email);
  }

  activate(): void {
    this._isActive = true;
  }

  /** @throws OwnAccountError when the administrator deactivates their own account. */
  deactivateBy(actorId: string): void {
    this.ensureNotOwnAccount(actorId);
    this._isActive = false;
  }

  /** @throws OwnAccountError when the administrator deletes their own account. */
  ensureDeletableBy(actorId: string): void {
    this.ensureNotOwnAccount(actorId);
  }

  private ensureNotOwnAccount(actorId: string): void {
    if (actorId === this.id) {
      throw new OwnAccountError();
    }
  }

  get email(): string {
    return this._email.toString();
  }

  get firstName(): string {
    return this._firstName;
  }

  get lastName(): string {
    return this._lastName;
  }

  /** A deactivated administrator keeps their account but can no longer log in. */
  get isActive(): boolean {
    return this._isActive;
  }
}

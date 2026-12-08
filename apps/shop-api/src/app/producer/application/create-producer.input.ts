export interface CreateProducerInput {
    readonly name: string;
    readonly email: string;
    readonly phone: string;
    readonly vatNumber: string;
    readonly addressLine1: string;
    readonly addressLine2?: string;
    readonly postalCode: string;
    readonly city: string;
    /** `true` par défaut. */
    readonly isActive?: boolean;
}

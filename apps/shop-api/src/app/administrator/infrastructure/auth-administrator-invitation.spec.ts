import { SendPasswordSetupLinkUseCase } from '../../auth/application/use-cases/send-password-setup-link.use-case';
import { AuthAdministratorInvitation } from './auth-administrator-invitation';
import { Administrator } from '../domain/administrator.entity';

const ALEX_ID = '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a';

describe('AuthAdministratorInvitation', () => {
    it("demande au contexte auth d'envoyer le lien de définition du mot de passe", async () => {
        const sendPasswordSetupLink = new SendPasswordSetupLinkUseCase(
            {
                findById: jest.fn(),
                findCredentialsByEmail: jest.fn(),
                findCredentialsById: jest.fn(),
                register: jest.fn(),
                save: jest.fn(),
                savePasswordHash: jest.fn()
            },
            { issue: jest.fn(), verify: jest.fn() },
            { send: jest.fn() }
        );
        const execute = jest.spyOn(sendPasswordSetupLink, 'execute').mockResolvedValue();
        const invitation = new AuthAdministratorInvitation(sendPasswordSetupLink);

        await invitation.invite(
            Administrator.reconstitute(ALEX_ID, {
                email: 'alex.martin@example.fr',
                firstName: 'Alex',
                lastName: 'Martin',
                isActive: true,
                emailVerified: true
            })
        );

        expect(execute).toHaveBeenCalledWith(ALEX_ID);
    });
});

import type { PasswordSetupEmailSender } from '../ports/password-setup-email-sender';
import type { ForgotPasswordToken } from '../ports/forgot-password-token';
import { SendPasswordSetupLinkUseCase } from './send-password-setup-link.use-case';
import type { UserRepository } from '../../domain/user.repository';
import { User } from '../../domain/user.entity';

const ADMIN_ID = '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a';

describe('SendPasswordSetupLinkUseCase', () => {
    let repository: jest.Mocked<UserRepository>;
    let forgotPasswordToken: jest.Mocked<ForgotPasswordToken>;
    let emailSender: jest.Mocked<PasswordSetupEmailSender>;
    let useCase: SendPasswordSetupLinkUseCase;

    beforeEach(() => {
        repository = {
            findById: jest.fn(),
            findCredentialsByEmail: jest.fn(),
            findCredentialsById: jest.fn(),
            register: jest.fn(),
            save: jest.fn(),
            savePasswordHash: jest.fn()
        };
        forgotPasswordToken = {
            issue: jest.fn().mockResolvedValue('setup.jwt'),
            verify: jest.fn()
        };
        emailSender = { send: jest.fn() };
        useCase = new SendPasswordSetupLinkUseCase(repository, forgotPasswordToken, emailSender);
    });

    it('émet un jeton lié au mot de passe actuel, puis envoie le lien', async () => {
        const credentials = {
            user: User.reconstitute(
                ADMIN_ID,
                'alex.martin@example.fr',
                'Alex',
                'Martin',
                'ADMIN',
                true,
                true
            ),
            passwordHash: ''
        };
        repository.findCredentialsById.mockResolvedValue(credentials);

        await useCase.execute(ADMIN_ID);

        expect(repository.findCredentialsById).toHaveBeenCalledWith(ADMIN_ID);
        expect(forgotPasswordToken.issue).toHaveBeenCalledWith(credentials);
        expect(emailSender.send).toHaveBeenCalledWith(credentials.user, 'setup.jwt');
    });

    it("n'envoie rien pour un compte inconnu", async () => {
        repository.findCredentialsById.mockResolvedValue(null);

        await expect(useCase.execute(ADMIN_ID)).resolves.toBeUndefined();
        expect(forgotPasswordToken.issue).not.toHaveBeenCalled();
        expect(emailSender.send).not.toHaveBeenCalled();
    });
});

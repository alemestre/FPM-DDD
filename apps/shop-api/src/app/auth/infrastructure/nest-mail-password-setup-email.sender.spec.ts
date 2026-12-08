import { NestMailPasswordSetupEmailSender } from './nest-mail-password-setup-email.sender';
import { PasswordSetupEmail } from './mail/password-setup.mail';
import type { ConfigService } from '@nestjs/config';
import { MailError, type Mailer } from '@nestjs/mail';
import { User } from '../domain/user.entity';
import { Logger } from '@nestjs/common';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

const USER_ID = '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a';

describe('NestMailPasswordSetupEmailSender', () => {
    const user = User.reconstitute(
        USER_ID,
        'alex.martin@example.fr',
        'Alex',
        'Martin',
        'ADMIN',
        true,
        true
    );
    let mailer: { send: jest.Mock };
    let sender: NestMailPasswordSetupEmailSender;

    beforeEach(() => {
        mailer = { send: jest.fn().mockResolvedValue({}) };
        const config = { getOrThrow: () => 'http://localhost:4200' } as unknown as ConfigService;
        sender = new NestMailPasswordSetupEmailSender(mailer as unknown as Mailer, config);
    });

    afterEach(() => jest.restoreAllMocks());

    it("envoie l'email avec un lien vers la page du mot de passe", async () => {
        await sender.send(user, 'a.b+c/d');

        expect(mailer.send).toHaveBeenCalledWith(PasswordSetupEmail, {
            to: { name: 'Alex Martin', address: 'alex.martin@example.fr' },
            data: {
                firstName: 'Alex',
                url: 'http://localhost:4200/admin/definir-mot-de-passe?token=a.b%2Bc%2Fd'
            }
        });
    });

    it("journalise un échec d'envoi sans le propager : le compte reste créé", async () => {
        const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation();
        mailer.send.mockRejectedValue(new MailError('SMTP indisponible', { permanent: false }));

        await expect(sender.send(user, 'token')).resolves.toBeUndefined();
        expect(logError).toHaveBeenCalledWith(expect.stringContaining(USER_ID), expect.any(String));
    });

    it('propage les erreurs qui ne viennent pas du mailer', async () => {
        const bug = new TypeError('bug');
        mailer.send.mockRejectedValue(bug);

        await expect(sender.send(user, 'token')).rejects.toBe(bug);
    });
});

import { FileTemplateEngine, InMemoryMailTransport, MailModule, Mailer } from '@nestjs/mail';
import { PasswordConfiguredEmail } from './password-configured.mail';
import { MAIL_LAYOUT } from './mail-options.factory';
import { Test } from '@nestjs/testing';
import { join } from 'node:path';

/** In the build, the templates are copied next to main.js; here they are read from the sources. */
const SOURCE_TEMPLATES_DIR = join(__dirname, '../../../../assets/mail/templates');
const URL = 'http://localhost:4200/admin/login';

describe('PasswordConfiguredEmail', () => {
    let mailer: Mailer;
    let transport: InMemoryMailTransport;

    beforeAll(async () => {
        transport = new InMemoryMailTransport();
        const moduleRef = await Test.createTestingModule({
            imports: [
                MailModule.forRoot({
                    transport,
                    templates: new FileTemplateEngine({
                        dir: SOURCE_TEMPLATES_DIR,
                        layout: MAIL_LAYOUT
                    }),
                    from: 'FPM <no-reply@fpm.local>'
                })
            ],
            providers: [PasswordConfiguredEmail]
        }).compile();
        mailer = moduleRef.get(Mailer);
    });

    const render = (firstName: string, url = URL) =>
        mailer.render(PasswordConfiguredEmail, { data: { firstName, url } });

    it('rend le template password-configured dans le layout, avec le bouton de connexion', async () => {
        const message = await render('Alex');

        expect(message.subject).toBe('Votre mot de passe est configuré');
        expect(message.html).toContain('<html lang="fr">');
        expect(message.html).toContain('Bonjour Alex,');
        expect(message.html).toContain('Votre mot de passe est configuré.');
        expect(message.html).toContain(`href="${URL}"`);
        expect(message.html).toContain('Me connecter');
    });

    it('utilise la version texte du template', async () => {
        const { text } = await render('Alex');

        expect(text).toContain('Bonjour Alex,');
        expect(text).toContain(URL);
        expect(text).toContain("Si vous n'êtes pas à l'origine de cette action");
    });

    it('échappe les valeurs insérées dans le HTML', async () => {
        const { html } = await render('<script>alert(1)</script>', 'http://x.test/?a="><b>');

        expect(html).not.toContain('<script>');
        expect(html).toContain('&lt;script&gt;');
        expect(html).not.toContain('"><b>');
    });

    it("s'envoie au destinataire", async () => {
        await mailer.send(PasswordConfiguredEmail, {
            to: { name: 'Alex Martin', address: 'alex.martin@example.fr' },
            data: { firstName: 'Alex', url: URL }
        });

        transport.assertSent((mail) => mail.subject === 'Votre mot de passe est configuré');
    });
});

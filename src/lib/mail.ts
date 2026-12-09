import { createTransport } from "nodemailer";
import { RESEND_API_KEY } from 'astro:env/server'
import { capFirst } from "./utils";

// Emails go out through Resend's SMTP service: https://resend.com/docs/send-with-smtp
// They are sent from pima.ozieblowski.dev, the domain verified in Resend (its DNS records are listed
// there), which keeps the site's mail apart from the iCloud mailbox on ozieblowski.dev; replies go to it.
// Without an API key, in local development, they are printed to the terminal instead of sent.
const print_instead = import.meta.env.DEV && !RESEND_API_KEY;

const nodemailer = createTransport(
    print_instead
        ? { streamTransport: true, buffer: true }
        : {
            host: "smtp.resend.com",
            port: 465,
            secure: true,
            auth: { user: "resend", pass: RESEND_API_KEY },
        },
    { from: 'PIMA alumni <noreply@pima.ozieblowski.dev>', replyTo: 'pima@ozieblowski.dev' },
);

/** sends the message (or prints it, see above) */
async function send(message: Parameters<typeof nodemailer.sendMail>[0]){
    const info = await nodemailer.sendMail(message);
    if(print_instead) console.log(`[mail, not sent] to ${message.to}: ${message.subject}\n${message.text}`);
    return info;
}

/**
 * 
 * @param {string} email 
 * @param {string} login 
 * @param {string} nom
 * @param {string} prenom 
 * @param {string} link one-time link to choose a password
 */
export function sendCreationMail(email: string, login: string, nom: string, prenom: string, link: string) {
    // look here for more examples: https://github.com/nodemailer/nodemailer/blob/master/examples/full.js

    let message = {
        // Comma separated list of recipients
        to: `${nom} ${prenom} [${login}] <${email}>`,

        // Subject of the message
        subject: 'Ton compte sur pima.ozieblowski.dev ❤️',

        // plaintext body
        text: `Salut ${capFirst(prenom)}! 
Un compte a été créé pour toi sur pima.ozieblowski.dev.

\tlogin: ${login}

Choisis ton mot de passe ici (lien valable 7 jours, utilisable une seule fois) :
${link}

(Si tu souhaites supprimer ton compte, tu peux répondre "BANANE" a ce email.)

Kind regards 🤙,
La team alumni PIMA`,

        list: {
            // List-Help: <mailto:admin@example.com?subject=help>
            help: 'pima@ozieblowski.dev',
        }
    };

    return send(message);
}

/**
 * @param emails where the link goes: the address the user typed in, or all of the account's
 * @param link one-time link to choose a new password
 */
export function sendResetMail(emails: string[], login: string, prenom: string, link: string) {
    return send({
        to: emails,
        subject: 'Nouveau mot de passe sur pima.ozieblowski.dev',
        text: `Salut ${capFirst(prenom)} !
Quelqu'un (sans doute toi) a demandé à changer le mot de passe du compte ${login}.

Choisis ton nouveau mot de passe ici (lien valable 1 heure, utilisable une seule fois) :
${link}

Si tu n'as rien demandé, ignore ce message : ton mot de passe actuel reste valable.

La team alumni PIMA`,
        list: { help: 'pima@ozieblowski.dev' },
    });
}

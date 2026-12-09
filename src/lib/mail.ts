import { createTransport } from "nodemailer";
import { SMTP_USER, SMTP_PWD } from 'astro:env/server'
import { capFirst } from "./utils";


const nodemailer = createTransport({
        host: "smtp.postmarkapp.com",
        port: 587, // 25, 2525, or 587 
        secure: false, // upgrade later with STARTTLS
        // possible auth methods: Plain text, CRAM-MD5, or TLS
        auth: {
            user: SMTP_USER,
            pass: SMTP_PWD,
        },
    },
    { // default message fields

        // sender info
        from: 'PIMA alumni <pima@ozieblowski.dev>',
    });
export default nodemailer;

// verify connection configuration
nodemailer.verify(function (error: Error | null) {
    if (error) console.log(error);
    else console.log("[info] SMTP server ready");
});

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

    return nodemailer.sendMail(message);
}

/**
 * @param emails the account's addresses (Sorbonne and recovery): the link goes to all of them
 * @param link one-time link to choose a new password
 */
export function sendResetMail(emails: string[], login: string, prenom: string, link: string) {
    return nodemailer.sendMail({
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

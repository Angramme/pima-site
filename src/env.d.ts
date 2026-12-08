declare namespace App {
    interface Locals {
        // set by src/middleware.ts; keep in sync with session_get_user in src/lib/sessions.ts
        user: {
            id: string,
            prenom: string,
            nom: string | null,
            admin: boolean,
            login: string,
            sleeping: boolean,
        } | null
    }
}

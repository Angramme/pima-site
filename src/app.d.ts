// See https://kit.svelte.dev/docs/types#app


// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			user: { // verify is is consistent with hooks.server.js
				id: string,
				prenom: string,
				nom: string | null,
				admin: boolean,
				login: string,
				sleeping: boolean,
			} | null
		}
		// interface PageData {}
		// interface Platform {}
	}
}

export {};

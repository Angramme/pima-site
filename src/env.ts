import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PASSWORD_HASH_SALT: { static: true },
	SMTP_USER: { static: true },
	SMTP_PWD: { static: true },
});

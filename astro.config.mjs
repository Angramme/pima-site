// @ts-check
import { defineConfig, envField } from 'astro/config';
import preact from '@astrojs/preact';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
	site: 'https://pima.ozieblowski.dev',
	// pages render on each request; the réglementation pages opt into prerendering
	output: 'server',
	adapter: vercel(),
	integrations: [preact()],
	// logins use our own session table (src/lib/sessions.ts), not Astro sessions
	session: false,
	// no Markdown pages; and Shiki's inline styles would not pass the CSP
	markdown: { syntaxHighlight: false },
	devToolbar: { enabled: false },
	// the réglementation pages before December 2026 (generated texts, in English)
	redirects: {
		'/reglementation/terms_of_use': '/reglementation/conditions-utilisation',
		'/reglementation/acceptable_use_policy': '/reglementation/conditions-utilisation',
		'/reglementation/disclaimer': '/reglementation/conditions-utilisation',
		'/reglementation/privacy_policy': '/reglementation/donnees-personnelles',
		'/reglementation/cookie_policy': '/reglementation/cookies',
		'/reglementation/banana_policy': '/reglementation',
	},
	env: {
		schema: {
			// Supabase: the transaction pooler URL (port 6543), see README
			DATABASE_URL: envField.string({ context: 'server', access: 'secret' }),
			// only needed to verify passwords hashed before 2026
			PASSWORD_HASH_SALT: envField.string({ context: 'server', access: 'secret', default: '' }),
			// Resend, for the account and password emails (src/lib/mail.ts); without it in development they are printed
			RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', default: '' }),
			// set on Vercel: its cron jobs send it, and /cron/daily refuses calls without it
			CRON_SECRET: envField.string({ context: 'server', access: 'secret', default: '' }),
		},
	},
	security: {
		// rejects cross-site form posts (the default, stated for clarity)
		checkOrigin: true,
		// Astro hashes its own scripts (islands, bundled <script>s) into a <meta> CSP;
		// frame-ancestors cannot go in a <meta>, it is sent as a header by src/middleware.ts.
		// Styles keep 'unsafe-inline': style attributes in the legal pages and Markdown.
		// Images may be linked from anywhere in Markdown descriptions.
		csp: {
			directives: [
				"default-src 'self'",
				"img-src 'self' data: https:",
				"font-src 'self'",
				"connect-src 'self'",
				"object-src 'none'",
				"base-uri 'self'",
				"form-action 'self'",
			],
			styleDirective: {
				resources: ["'self'", "'unsafe-inline'"],
			},
		},
	},
	vite: {
		plugins: [tailwindcss()],
	},
});

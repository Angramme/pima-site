import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({
				runtime: 'nodejs22.x'
			}),
			prerender: {
				handleHttpError: 'warn',
			},
			// SvelteKit adds nonces/hashes for its own inline scripts, so no 'unsafe-inline' scripts.
			// Styles keep 'unsafe-inline': Svelte style attributes and the legal pages' embedded CSS.
			// Images may be linked from anywhere in Markdown descriptions.
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:', 'https:'],
					'font-src': ['self'],
					'connect-src': ['self'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none'],
				},
			},
		}),
		tailwindcss()
	]
});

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
			}
		}),
		tailwindcss()
	]
});

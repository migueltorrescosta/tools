import { defineConfig } from '@playwright/test';

const port = Number(process.env.PW_PORT ?? 5173);

export default defineConfig({
	retries: process.env.CI ? 1 : 0,
	forbidOnly: !!process.env.CI,
	reporter: 'list',
	webServer: {
		command: `pnpm dev --port ${port} --strictPort`,
		port,
		reuseExistingServer: !process.env.CI,
		timeout: 120000
	},
	testMatch: '**/*.e2e.{ts,js}',
	// Not the default test-results/: in dev, SvelteKit's server-side fetch of the /test-results
	// route (the search index fetches every page) reads that folder and fails.
	outputDir: '.playwright-results'
});

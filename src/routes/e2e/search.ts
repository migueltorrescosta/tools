import type { Page } from '@playwright/test';

/** Resolves once the top-bar search has the page-text index; a cold dev server renders every
 * page to build it. Call before the action that focuses the field. */
export const pageIndex = (page: Page) =>
	page.waitForResponse((r) => r.url().endsWith('/search-index.json') && r.ok(), {
		timeout: 90_000
	});

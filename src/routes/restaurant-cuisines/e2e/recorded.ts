import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

export const QLEVER = 'https://qlever.dev/**';

/** An answer cut from the live server's: 13 countries, one of them (Nigeria) below 300 tagged. */
export const RECORDED = readFileSync(new URL('./recorded.json', import.meta.url), 'utf8');

const CORS = { 'Access-Control-Allow-Origin': '*' };

/** Answer for QLever, so that no test reaches the public server. */
export const answer = (page: Page, status: number, body: string, headers = {}) =>
	page.route(QLEVER, (route) =>
		route.fulfill({
			status,
			body,
			headers: { ...CORS, ...headers },
			contentType: 'application/json'
		})
	);

export const answerFromRecording = (page: Page) => answer(page, 200, RECORDED);

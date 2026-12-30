import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { QLEVER } from '../../restaurant-cuisines/e2e/recorded';

export { QLEVER };
export const TILES = 'https://tiles.openfreemap.org/**';

type Rows = (string | null)[][];
/** Answers of the live server about the middle of Aveiro (© OpenStreetMap contributors, ODbL). */
const RECORDED = JSON.parse(readFileSync(new URL('./recorded.json', import.meta.url), 'utf8')) as {
	cities: Record<string, Rows>;
	regions: Rows;
	streets: Rows;
	places: Record<string, Rows>;
};

/** As the server writes them: each value in quotes. */
export const answerOf = (rows: Rows) =>
	JSON.stringify({
		status: 'OK',
		resultsize: rows.length,
		res: rows.map((row) => row.map((v) => (v === null ? null : `"${v}"`)))
	});

export type Question = 'cities' | 'regions' | 'streets' | 'places';
export const questionOf = (query: string): Question =>
	query.includes('REGEX')
		? 'cities'
		: query.includes('sfContains')
			? 'regions'
			: query.includes('osmkey:highway ?h')
				? 'streets'
				: 'places';

export function recordedAnswer(query: string): string {
	switch (questionOf(query)) {
		case 'cities':
			return answerOf(
				Object.entries(RECORDED.cities).find(([start]) => query.includes(`"^[${start[0]}`))?.[1] ??
					[]
			);
		case 'regions':
			return answerOf(RECORDED.regions.filter(([id]) => query.includes(`<${id}>`)));
		case 'streets':
			return answerOf(RECORDED.streets);
		case 'places':
			return answerOf(
				Object.entries(RECORDED.places).find(([tag]) => {
					const [key, value] = tag.split('=');
					return query.includes(`Key:${key}> "${value}"`);
				})?.[1] ?? []
			);
	}
}

/** Answers for the data server, so no test reaches it, and keeps the questions asked. */
export async function answerRecorded(page: Page): Promise<string[]> {
	const asked: string[] = [];
	await page.route(QLEVER, (route) => {
		const query = new URLSearchParams(route.request().postData() ?? '').get('query') ?? '';
		asked.push(query);
		return route.fulfill({
			body: recordedAnswer(query),
			headers: { 'Access-Control-Allow-Origin': '*' },
			contentType: 'application/json'
		});
	});
	return asked;
}

/** Answers for the map service with a plain background, so no test reaches it. */
export const stubMap = (page: Page, extra: { sources?: object; layers?: object[] } = {}) =>
	page.route(TILES, (route) =>
		route.request().url().includes('/styles/')
			? route.fulfill({
					json: {
						version: 8,
						glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
						sources: extra.sources ?? {},
						layers: [
							{ id: 'background', type: 'background', paint: { 'background-color': '#fff' } },
							...(extra.layers ?? [])
						]
					},
					headers: { 'Access-Control-Allow-Origin': '*' }
				})
			: route.fulfill({ status: 404, headers: { 'Access-Control-Allow-Origin': '*' } })
	);

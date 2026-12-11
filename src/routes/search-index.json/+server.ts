import { json } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { routes } from '#lib/routes.js';
import type { PageText } from '#lib/search.js';
import { pageText } from '#lib/server/page-text.js';

// Built once with the site: the top-bar search fetches it the first time someone types.
export const prerender = true;

// Each tool's ⓘ texts, which the prerendered page doesn't hold until someone opens them.
const helpModules = import.meta.glob<Record<string, unknown>>('/src/routes/*/lib/help.ts', {
	eager: true
});

function strings(value: unknown): string[] {
	if (typeof value === 'string') return [value];
	if (Array.isArray(value)) return value.flatMap(strings);
	if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
	return [];
}

export async function GET({ fetch }) {
	const texts = await Promise.all(
		routes.map(async (route) => {
			const response = await fetch(resolve(route.path as '/'));
			if (!response.ok) throw new Error(`${route.path} answered ${response.status}`);
			const help = strings(helpModules[`/src/routes${route.path}/lib/help.ts`] ?? {});
			return [route.path, [pageText(await response.text()), ...help].join(' ')] as const;
		})
	);
	return json(Object.fromEntries(texts) satisfies PageText);
}

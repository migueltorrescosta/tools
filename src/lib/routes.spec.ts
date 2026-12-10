import { describe, it, expect } from 'vitest';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { GROUP_EMOJI, isNew, NEW_DAYS, routes, TOOL_GROUPS } from './routes';

const routesDir = resolve('src/routes');
const toolDirs = readdirSync(routesDir, { withFileTypes: true })
	.filter((d) => d.isDirectory() && existsSync(resolve(routesDir, d.name, '+page.svelte')))
	.map((d) => `/${d.name}`)
	.sort();

describe('index page routes', () => {
	it('lists every tool route exactly once', () => {
		const listed = routes.map((r) => r.path);
		expect(new Set(listed).size).toBe(listed.length);
		expect([...listed].sort()).toEqual(toolDirs);
	});

	it('gives every route a name and description', () => {
		for (const r of routes) {
			expect(r.name.trim()).not.toBe('');
			expect(r.description.trim()).not.toBe('');
		}
	});

	it('puts every route in a known group and leaves no group empty', () => {
		for (const r of routes) expect(TOOL_GROUPS).toContain(r.group);
		for (const g of TOOL_GROUPS) expect(routes.some((r) => r.group === g)).toBe(true);
	});

	it('keeps descriptions to one short sentence', () => {
		for (const r of routes) {
			expect(r.description.length, r.path).toBeLessThanOrEqual(60);
			expect(r.description.endsWith('.'), r.path).toBe(true);
		}
	});

	it('keeps the index to at most five boxes, each with an emoji', () => {
		expect(TOOL_GROUPS.length).toBeLessThanOrEqual(5);
		for (const g of TOOL_GROUPS) expect(GROUP_EMOJI[g]).toMatch(/^\p{Extended_Pictographic}/u);
	});

	it('gives every tool one emoji, and no two tools the same', () => {
		for (const r of routes) expect(r.emoji, r.path).toMatch(/^\p{Extended_Pictographic}\uFE0F?$/u);
		expect(new Set(routes.map((r) => r.emoji)).size).toBe(routes.length);
	});

	it('keeps keywords lower case and distinct', () => {
		for (const r of routes) {
			for (const k of r.keywords) expect(k, r.path).toBe(k.toLowerCase().trim());
			expect(new Set(r.keywords).size, r.path).toBe(r.keywords.length);
		}
	});

	it('dates every tool with a real day', () => {
		for (const r of routes) {
			expect(r.added, r.path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(new Date(`${r.added}T00:00:00Z`).toISOString().slice(0, 10), r.path).toBe(r.added);
		}
	});

	it('links two or three other, existing tools as related', () => {
		const paths = new Set<string>(routes.map((r) => r.path));
		for (const r of routes) {
			expect(r.related.length, r.path).toBeGreaterThanOrEqual(2);
			expect(r.related.length, r.path).toBeLessThanOrEqual(3);
			expect(new Set(r.related).size, r.path).toBe(r.related.length);
			for (const p of r.related) {
				expect(p, r.path).not.toBe(r.path);
				expect(paths.has(p), `${r.path} → ${p}`).toBe(true);
			}
		}
	});

	it('calls a tool new for NEW_DAYS from its added day', () => {
		const route = { ...routes[0], added: '2026-12-01' };
		expect(isNew(route, new Date('2026-11-30T23:00:00Z'))).toBe(false);
		expect(isNew(route, new Date('2026-12-01T00:00:00Z'))).toBe(true);
		const last = new Date(Date.parse('2026-12-01T00:00:00Z') + NEW_DAYS * 86_400_000 - 1);
		expect(isNew(route, last)).toBe(true);
		expect(isNew(route, new Date(last.getTime() + 1))).toBe(false);
	});
});

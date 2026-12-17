// Build src/routes/government-finances/data/summary.json and data/detail/<ISO2>.json from the
// source files in data/sources/countries (written by fetch.ts). The rules live in
// src/lib/government-finances/build.ts, which the spec also uses to check the output is in sync.
//
// Usage: node scripts/government-finances/build.ts
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	buildAll,
	formatDetail,
	formatSummary,
	sumIssues,
	unexplained
} from '../../src/lib/government-finances/build.ts';
import type { SourceFile } from '../../src/lib/government-finances/schema.ts';

const DATA = 'src/routes/government-finances/data';
const COUNTRIES = join(DATA, 'sources', 'countries');

const files = readdirSync(COUNTRIES)
	.filter((f) => f.endsWith('.json'))
	.sort()
	.map((f) => JSON.parse(readFileSync(join(COUNTRIES, f), 'utf8')) as SourceFile);

const { summary, details } = buildAll(files, new Date().toISOString().slice(0, 10));
writeFileSync(join(DATA, 'summary.json'), formatSummary(summary));
rmSync(join(DATA, 'detail'), { recursive: true, force: true });
mkdirSync(join(DATA, 'detail'));
for (const d of details) writeFileSync(join(DATA, 'detail', `${d.id}.json`), formatDetail(d));

const issues = summary.countries.flatMap((c, i) => sumIssues(c, details[i], summary.firstYear));
const { issues: open, stale } = unexplained(issues);
console.log(
	`summary.json: ${summary.countries.length} countries, ${summary.firstYear}-${summary.lastYear}; ${issues.length} sum-check failures, ${open.length} without an exception, ${stale.length} stale exceptions`
);
for (const i of open) console.log(`  ${i.country} ${i.check} ${i.year}: ${i.detail}`);
for (const e of stale) console.log(`  stale: ${e.country} ${e.check} ${e.years.join('-')}`);

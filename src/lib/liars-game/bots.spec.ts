import { describe, expect, it } from 'vitest';
import {
	FAMILIES,
	PRESETS,
	botName,
	makeBot,
	matchPreset,
	poorest,
	poorestOther,
	preset,
	specProblems
} from './bots';
import type { BotView } from './engine';

const view = (over: Partial<BotView> = {}): BotView => ({
	round: 1,
	n: 3,
	n0: 4,
	me: 0,
	wealth: [10_000, 6000, 8000, 0],
	alive: [true, true, true, false],
	random: () => 0.5,
	...over
});

describe('helpers', () => {
	it('poorest ignores players who are out', () => {
		expect(poorestOther(view())).toBe(6000);
		expect(poorest(view({ me: 1 }))).toBe(6000);
		expect(poorestOther(view({ me: 1 }))).toBe(8000);
	});
});

describe('presets', () => {
	it('every preset is a valid spec with a unique id', () => {
		expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
		for (const p of PRESETS) expect(specProblems(p)).toEqual([]);
	});

	it('names a spec by its preset, else its family', () => {
		expect(botName(preset('half'))).toBe('Half');
		expect(botName({ family: 'fixed', params: [0.3] })).toBe('Fixed share');
		expect(matchPreset({ family: 'fixed', params: [0.3] })).toBeUndefined();
	});

	it('fixed shares, ramp and exponential decay match the notebook', () => {
		expect(makeBot(preset('ninety'))(view())).toBe(0.9);
		// two over n: 1 − (n − 2)/n0 = 1 − 1/4
		expect(makeBot(preset('two-over-n'))(view())).toBeCloseTo(0.75, 12);
		// exponential decay: 1 − 0.3^(1 + n0 − n) = 1 − 0.3² in round 2
		expect(makeBot(preset('exp'))(view())).toBeCloseTo(0.91, 12);
		expect(makeBot(preset('exp'))(view({ round: 0, n: 4 }))).toBeCloseTo(0.7, 12);
	});

	it('first-round bots draw between low and high, then follow their rule', () => {
		expect(makeBot(preset('custom'))(view({ round: 0 }))).toBeCloseTo(0.55, 12);
		expect(makeBot(preset('eefr'))(view({ round: 0 }))).toBe(0.5);
		expect(makeBot(preset('eefr'))(view())).toBe(1);
	});

	it('"slightly more" gives the poorest other player’s wealth plus 1 cent, as a share', () => {
		expect(makeBot(preset('more'))(view())).toBeCloseTo(6001 / 10_000, 12);
		expect(makeBot(preset('more'))(view({ n: 2 }))).toBe(1);
	});

	it('"slightly less" now returns a share, not yen (notebook bug fixed)', () => {
		const share = makeBot(preset('less'))(view());
		expect(share).toBeCloseTo(5999 / 10_000, 12);
		expect(share).toBeLessThan(1);
	});

	it('"hrna ox" returns shares: a random part of the poorest’s wealth, then 1 cent above it', () => {
		const bot = makeBot(preset('hrna'));
		// round 1 of 2 early ones: 6000 × (0.1 + 0.4 × 0.5) / 10000
		expect(bot(view())).toBeCloseTo((6000 * 0.3) / 10_000, 12);
		expect(bot(view({ round: 2 }))).toBeCloseTo(6001 / 10_000, 12);
	});
});

describe('specProblems', () => {
	it('flags out-of-range and non-integer parameters', () => {
		expect(specProblems({ family: 'fixed', params: [1.5] })).toHaveLength(1);
		expect(specProblems({ family: 'more', params: [0, 1, 0.5] })).toHaveLength(1);
		expect(specProblems({ family: 'random', params: [0.8, 0.2] })).toEqual([
			'Keep low at most high.'
		]);
		expect(specProblems({ family: 'nope', params: [] })).toEqual(['Pick a bot.']);
		expect(specProblems({ family: 'fixed', params: [] })).toEqual(['Set every parameter.']);
	});

	it('every family has a short label and description', () => {
		for (const f of FAMILIES) {
			expect(f.label.length).toBeGreaterThan(0);
			expect(f.about.length).toBeGreaterThan(0);
		}
	});
});

import { describe, expect, it } from 'vitest';
import { cellAt, FAR, Grid } from './distance';
import { metresPerDegree, widen, type Box } from './geometry';
import { isWalkable, Network, type Way } from './network';

// Hand-made streets, in metres east and north of a corner.
const LON = 10;
const LAT = 50;
const box: Box = (() => {
	const m = metresPerDegree(LAT);
	return { west: LON, south: LAT, east: LON + 1000 / m.x, north: LAT + 1000 / m.y };
})();
const M = metresPerDegree((box.south + box.north) / 2);
type XY = [number, number];
const at = ([x, y]: XY) => `${(LON + x / M.x).toFixed(7)} ${(LAT + y / M.y).toFixed(7)}`;
const line = (...points: XY[]) => `LINESTRING(${points.map(at).join(',')})`;
const point = (p: XY) => `POINT(${at(p)})`;
const area = (...points: XY[]) => `POLYGON((${[...points, points[0]].map(at).join(',')}))`;

const way = (wkt: string, tags: Partial<Way> = {}): Way => ({
	highway: 'residential',
	foot: null,
	access: null,
	motorroad: null,
	sidewalk: null,
	...tags,
	wkt
});
function grid(ways: Way[], minPiece = 0): Grid {
	const network = new Network(widen(box, 500));
	for (const w of ways) network.add(w);
	return new Grid(network.finish(minPiece), box);
}
const cell = ([x, y]: XY) => cellAt(box, LON + x / M.x, LAT + y / M.y);
/** Within a cell's width: a cell stands for its middle. */
const near = (metres: number, expected: number) =>
	expect(Math.abs(metres - expected), `${metres} for ${expected}`).toBeLessThanOrEqual(26);

describe('distances along streets', () => {
	it('adds the stretch from the spot and from the place to the street', () => {
		const d = grid([way(line([0, 500], [1000, 500]))]).distances([point([800, 530])]);
		near(d[cell([200, 500])], 600 + 30);
		near(d[cell([200, 550])], 50 + 600 + 30);
		// On the same piece of street, the way is direct.
		near(d[cell([700, 500])], 100 + 30);
	});

	it('turns corners', () => {
		const d = grid([way(line([100, 100], [900, 100], [900, 900]))]).distances([point([900, 900])]);
		near(d[cell([100, 100])], 1600);
	});

	// A street on each bank, 100 m apart, joined by one bridge at the eastern end.
	const banks = [way(line([0, 400], [900, 400])), way(line([0, 550], [900, 550]))];
	const bridge = line([900, 400], [900, 550]);
	it('goes round by the only bridge over a river', () => {
		const d = grid([...banks, way(bridge)]).distances([point([100, 550])]);
		near(d[cell([100, 400])], 800 + 150 + 800);
		near(d[cell([850, 400])], 50 + 150 + 800);
		expect(d[cell([150, 550])]).toBeLessThan(80);
	});
	it('does not cross when the bridge is closed to walkers', () => {
		for (const closed of [{ foot: 'no' }, { access: 'private' }, { highway: 'motorway' }]) {
			const d = grid([...banks, way(bridge, closed)]).distances([point([100, 550])]);
			expect(d[cell([100, 400])]).toBe(FAR);
		}
	});
	it('does not climb from a street to the bridge above it', () => {
		const d = grid([way(line([0, 500], [1000, 500])), way(line([500, 0], [500, 1000]))]).distances([
			point([500, 1000])
		]);
		expect(d[cell([100, 500])]).toBe(FAR);
	});

	it('counts places and streets outside the box', () => {
		const streets = [
			way(line([500, 500], [500, 1300])),
			way(line([500, 1300], [700, 1300], [700, 500]))
		];
		const d = grid(streets).distances([point([500, 1200])]);
		near(d[cell([500, 900])], 300);
		near(d[cell([700, 900])], 100 + 200 + 400);
	});

	it('takes the nearest of several places, and none past two kilometres', () => {
		const snake = line(
			...Array.from({ length: 6 }, (_, i): XY[] =>
				i % 2
					? [
							[900, i * 180],
							[50, i * 180]
						]
					: [
							[50, i * 180],
							[900, i * 180]
						]
			).flat()
		);
		const g = grid([way(snake)]);
		near(g.distances([point([50, 0]), point([900, 0])])[cell([700, 0])], 200);
		expect(g.distances([point([50, 0])])[cell([100, 900])]).toBe(FAR);
	});

	it('leaves out spots with no street near, and places far from any', () => {
		const g = grid([way(line([0, 100], [1000, 100]))]);
		const judged = g.judged();
		expect([judged[cell([500, 150])], judged[cell([500, 500])]]).toEqual([1, 0]);
		expect(g.distances([point([500, 600])]).every((d) => d === FAR)).toBe(true);
	});

	it('leaves out small pieces that join nothing', () => {
		const streets = [way(line([0, 100], [1000, 100])), way(line([480, 140], [520, 140]))];
		const spot = cell([500, 140]);
		expect(grid(streets, 0).distances([point([0, 100])])[spot]).toBe(FAR);
		near(grid(streets, 100).distances([point([0, 100])])[spot], 540);
	});

	it('takes 5 km of joined streets for enough, as the page does', () => {
		const large = widen(box, 5000);
		for (const [metres, judged] of [
			[4500, 0],
			[5500, 1]
		]) {
			const network = new Network(large);
			network.add(way(line([500, 500], [500 + metres, 500])));
			expect(new Grid(network.finish(), box).judged()[cell([700, 500])], `${metres} m`).toBe(
				judged
			);
		}
	});

	it('walks through corridors but does not open onto them', () => {
		const hall = way(line([500, 100], [500, 300]), { highway: 'corridor' });
		const streets = [100, 300].map((y) => way(line([0, y], [500, y], [1000, y])));
		const g = grid([...streets, hall]);
		near(g.distances([point([500, 300])])[cell([500, 100])], 200);
		expect(g.judged()[cell([500, 200])]).toBe(0);
	});
});

describe('large places', () => {
	// Streets along the west and the east side of a park, joined far to the north.
	const streets = [way(line([200, 100], [200, 900], [800, 900], [800, 100]))];
	const park = area([210, 200], [790, 200], [790, 400], [210, 400]);
	it('are reached at their edge, not their middle', () => {
		const d = grid(streets).distances([park]);
		near(d[cell([200, 600])], 200 + 10);
		near(d[cell([800, 600])], 200 + 10);
	});
	it('are 0 inside, and not in their holes', () => {
		const g = grid([way(line([0, 300], [1000, 300]))]);
		const ring = `POLYGON((${[
			[100, 100],
			[900, 100],
			[900, 500],
			[100, 500],
			[100, 100]
		]
			.map((p) => at(p as XY))
			.join(',')}),(${[
			[400, 200],
			[600, 200],
			[600, 400],
			[400, 400],
			[400, 200]
		]
			.map((p) => at(p as XY))
			.join(',')}))`;
		const d = g.distances([ring]);
		expect(d[cell([150, 300])]).toBe(0);
		expect(d[cell([500, 300])]).toBeGreaterThan(50);
	});
	it('are reached from the nearest street when none touches them', () => {
		const d = grid([way(line([0, 100], [1000, 100]))]).distances([
			area([400, 180], [600, 180], [600, 300], [400, 300])
		]);
		near(d[cell([400, 100])], 80);
	});
});

describe('isWalkable', () => {
	const walk = (tags: Partial<Way>) => isWalkable(way('', tags));
	it('lets walkers onto streets and paths, not motorways', () => {
		expect(['residential', 'footway', 'steps', 'track'].every((highway) => walk({ highway }))).toBe(
			true
		);
		expect(
			['motorway', 'construction', 'bus_stop', null].some((highway) => walk({ highway }))
		).toBe(false);
	});
	it('keeps to foot= first, then to access=', () => {
		expect(walk({ foot: 'no' })).toBe(false);
		expect(walk({ foot: 'use_sidepath' })).toBe(false);
		expect(walk({ access: 'private' })).toBe(false);
		expect(walk({ access: 'no' })).toBe(false);
		expect(walk({ access: 'private', foot: 'yes' })).toBe(true);
		expect(walk({ access: 'yes', foot: 'private' })).toBe(false);
		expect(walk({ access: 'customers' })).toBe(true);
		expect(walk({ access: 'delivery;destination' })).toBe(true);
	});
	it('takes a trunk road only with a pavement or foot=', () => {
		expect(walk({ highway: 'trunk' })).toBe(false);
		expect(walk({ highway: 'trunk', sidewalk: 'both' })).toBe(true);
		expect(walk({ highway: 'trunk', sidewalk: 'separate' })).toBe(false);
		expect(walk({ highway: 'trunk', foot: 'yes' })).toBe(true);
		expect(walk({ highway: 'primary', motorroad: 'yes' })).toBe(false);
	});
});

it('gives the roads as lines, without paths', () => {
	const network = new Network(widen(box, 500));
	network.add(way(line([0, 0], [100, 0], [100, 100])));
	network.add(way(line([300, 0], [300, 100])));
	network.add(way(line([500, 0], [500, 100]), { highway: 'footway' }));
	const roads = network.finish(0).roads();
	expect(roads.map((r) => r.length)).toEqual([3, 2]);
	expect(roads[0][0][0]).toBeCloseTo(LON, 5);
	expect(roads[0][0][1]).toBeCloseTo(LAT, 5);
});

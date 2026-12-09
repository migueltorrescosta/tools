/**
 * Dormand–Prince 5(4) with FSAL and a PI step-size controller (Hairer, Nørsett
 * and Wanner, Solving ODEs I, §II.4–5): MATLAB's ode45 and pplane's default.
 */

/** The vector field: writes (ẋ, ẏ) at (x, y) into `out`. */
export type Field = (x: number, y: number, out: Float64Array) => void;

export type StopReason =
	'time' | 'escape' | 'blowup' | 'nonfinite' | 'equilibrium' | 'closed' | 'steps';

export interface Box {
	minX: number;
	maxX: number;
	minY: number;
	maxY: number;
}

export interface IntegrateOptions {
	/** +1 forwards in time, −1 backwards. */
	direction: 1 | -1;
	/** Largest |t|. */
	tMax: number;
	rtol: number;
	atol: number;
	/** Stop once the orbit leaves this box. */
	bounds: Box;
	/** Largest distance moved in one step, so the polyline stays smooth on screen. */
	maxStepLength: number;
	/** Stop once the speed falls below this (an equilibrium is reached). */
	restSpeed: number;
	/** Stop once the orbit comes back within this distance of its start, after leaving it. */
	closeDistance: number;
	maxSteps: number;
}

export interface Orbit {
	t: number[];
	x: number[];
	y: number[];
	stop: StopReason;
}

// Dormand–Prince coefficients.
const C2 = 1 / 5,
	C3 = 3 / 10,
	C4 = 4 / 5,
	C5 = 8 / 9;
const A21 = 1 / 5;
const A31 = 3 / 40,
	A32 = 9 / 40;
const A41 = 44 / 45,
	A42 = -56 / 15,
	A43 = 32 / 9;
const A51 = 19372 / 6561,
	A52 = -25360 / 2187,
	A53 = 64448 / 6561,
	A54 = -212 / 729;
const A61 = 9017 / 3168,
	A62 = -355 / 33,
	A63 = 46732 / 5247,
	A64 = 49 / 176,
	A65 = -5103 / 18656;
const B1 = 35 / 384,
	B3 = 500 / 1113,
	B4 = 125 / 192,
	B5 = -2187 / 6784,
	B6 = 11 / 84;
// Error weights: 5th-order minus 4th-order solution.
const E1 = 71 / 57600,
	E3 = -71 / 16695,
	E4 = 71 / 1920,
	E5 = -17253 / 339200,
	E6 = 22 / 525,
	E7 = -1 / 40;

/** Integrate from (x0, y0) until a stop condition; t runs from 0 in the chosen direction. */
export function integrate(f: Field, x0: number, y0: number, o: IntegrateOptions): Orbit {
	const s = o.direction;
	const F: Field = (x, y, out) => {
		f(x, y, out);
		out[0] *= s;
		out[1] *= s;
	};
	const k = Array.from({ length: 7 }, () => new Float64Array(2));
	const t: number[] = [0];
	const xs: number[] = [x0];
	const ys: number[] = [y0];
	let x = x0;
	let y = y0;
	let tt = 0;
	F(x, y, k[0]);
	if (!Number.isFinite(k[0][0]) || !Number.isFinite(k[0][1]))
		return { t, x: xs, y: ys, stop: 'nonfinite' };
	const speed0 = Math.hypot(k[0][0], k[0][1]);
	if (speed0 < o.restSpeed) return { t, x: xs, y: ys, stop: 'equilibrium' };
	let h = Math.min(o.tMax, o.maxStepLength / speed0) * 0.5;
	let errOld = 1e-4;
	let left = false;
	let accepted = 0;
	const tmp = new Float64Array(2);

	for (let n = 0; n < o.maxSteps * 4; n++) {
		if (accepted >= o.maxSteps) return { t, x: xs, y: ys, stop: 'steps' };
		const speed = Math.hypot(k[0][0], k[0][1]);
		h = Math.min(h, o.maxStepLength / speed, o.tMax - tt);
		if (h < 1e-12 * Math.max(1, tt)) return { t, x: xs, y: ys, stop: 'blowup' };

		F(x + h * A21 * k[0][0], y + h * A21 * k[0][1], k[1]);
		F(x + h * (A31 * k[0][0] + A32 * k[1][0]), y + h * (A31 * k[0][1] + A32 * k[1][1]), k[2]);
		F(
			x + h * (A41 * k[0][0] + A42 * k[1][0] + A43 * k[2][0]),
			y + h * (A41 * k[0][1] + A42 * k[1][1] + A43 * k[2][1]),
			k[3]
		);
		F(
			x + h * (A51 * k[0][0] + A52 * k[1][0] + A53 * k[2][0] + A54 * k[3][0]),
			y + h * (A51 * k[0][1] + A52 * k[1][1] + A53 * k[2][1] + A54 * k[3][1]),
			k[4]
		);
		F(
			x + h * (A61 * k[0][0] + A62 * k[1][0] + A63 * k[2][0] + A64 * k[3][0] + A65 * k[4][0]),
			y + h * (A61 * k[0][1] + A62 * k[1][1] + A63 * k[2][1] + A64 * k[3][1] + A65 * k[4][1]),
			k[5]
		);
		const xn = x + h * (B1 * k[0][0] + B3 * k[2][0] + B4 * k[3][0] + B5 * k[4][0] + B6 * k[5][0]);
		const yn = y + h * (B1 * k[0][1] + B3 * k[2][1] + B4 * k[3][1] + B5 * k[4][1] + B6 * k[5][1]);
		F(xn, yn, k[6]);

		const ex =
			h * (E1 * k[0][0] + E3 * k[2][0] + E4 * k[3][0] + E5 * k[4][0] + E6 * k[5][0] + E7 * k[6][0]);
		const ey =
			h * (E1 * k[0][1] + E3 * k[2][1] + E4 * k[3][1] + E5 * k[4][1] + E6 * k[5][1] + E7 * k[6][1]);
		const sx = o.atol + o.rtol * Math.max(Math.abs(x), Math.abs(xn));
		const sy = o.atol + o.rtol * Math.max(Math.abs(y), Math.abs(yn));
		const err = Math.sqrt(((ex / sx) ** 2 + (ey / sy) ** 2) / 2);

		if (!Number.isFinite(err) || !Number.isFinite(xn) || !Number.isFinite(yn)) {
			// Shrink and retry; a field that is not finite here ends the orbit below.
			h /= 10;
			continue;
		}
		if (err <= 1) {
			const px = x;
			const py = y;
			tt += h;
			x = xn;
			y = yn;
			t.push(s * tt);
			xs.push(x);
			ys.push(y);
			accepted++;
			tmp[0] = k[6][0];
			tmp[1] = k[6][1];
			k[0].set(tmp);
			if (!Number.isFinite(k[0][0]) || !Number.isFinite(k[0][1]))
				return { t, x: xs, y: ys, stop: 'nonfinite' };
			if (x < o.bounds.minX || x > o.bounds.maxX || y < o.bounds.minY || y > o.bounds.maxY)
				return { t, x: xs, y: ys, stop: 'escape' };
			if (Math.hypot(k[0][0], k[0][1]) < o.restSpeed)
				return { t, x: xs, y: ys, stop: 'equilibrium' };
			if (!left && Math.hypot(x - x0, y - y0) > 10 * o.closeDistance) left = true;
			else if (left && segmentDistance(x0, y0, px, py, x, y) < o.closeDistance)
				return { t, x: xs, y: ys, stop: 'closed' };
			if (tt >= o.tMax) return { t, x: xs, y: ys, stop: 'time' };
			// PI controller (Hairer–Wanner II.4): h ← 0.9 h err^−α errOld^β, β = 0.04, α = 0.2 − 0.75β.
			const fac = 0.9 * Math.pow(err || 1e-10, -0.17) * Math.pow(errOld, 0.04);
			h *= Math.min(5, Math.max(0.2, fac));
			errOld = Math.max(err, 1e-4);
		} else {
			h *= Math.max(0.2, 0.9 * Math.pow(err, -1 / 5));
		}
	}
	return { t, x: xs, y: ys, stop: 'steps' };
}

/** Distance from (qx, qy) to the segment from (ax, ay) to (bx, by). */
function segmentDistance(qx: number, qy: number, ax: number, ay: number, bx: number, by: number) {
	const dx = bx - ax;
	const dy = by - ay;
	const len2 = dx * dx + dy * dy;
	const u = len2 > 0 ? Math.min(1, Math.max(0, ((qx - ax) * dx + (qy - ay) * dy) / len2)) : 0;
	return Math.hypot(qx - ax - u * dx, qy - ay - u * dy);
}

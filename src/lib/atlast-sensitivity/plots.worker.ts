/** Web Worker computing the AtLAST Sensitivity plots (see plots.ts); only the latest request runs. */
import { loadAtmosphere } from './load.js';
import { plotData, type PlotRequest, type PlotResponse } from './plots.js';

let latest = 0;

self.onmessage = async (e: MessageEvent<PlotRequest>) => {
	const { id, setup, atmosphereUrl } = e.data;
	latest = id;
	try {
		const atm = await loadAtmosphere(atmosphereUrl);
		// A newer request arrived while the table loaded or an older one ran.
		await new Promise((r) => setTimeout(r));
		if (id !== latest) return;
		const data = plotData(atm, setup);
		const transfer = [data.generic, ...data.chosen].flatMap((c) => [c.f.buffer, c.sefd.buffer]);
		transfer.push(data.grid.buffer);
		self.postMessage({ id, data } satisfies PlotResponse, { transfer });
	} catch (err) {
		self.postMessage({ id, error: String(err) } satisfies PlotResponse);
	}
};

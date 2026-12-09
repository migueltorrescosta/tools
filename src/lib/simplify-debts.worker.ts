// Settles large groups off the main thread (the exact search takes up to ~1 s on a phone).
import { settle } from './simplify-debts';

self.onmessage = (e: MessageEvent<{ id: number; balances: number[] }>) => {
	self.postMessage({ id: e.data.id, settlement: settle(e.data.balances) });
};

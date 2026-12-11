import { resolve } from '$app/paths';
import { routes, type ToolRoute } from './routes.js';

/** The tool a page URL's pathname belongs to, if any. */
export function toolAt(pathname: string): ToolRoute | undefined {
	return routes.find((route) => resolve(route.path as '/') === pathname);
}

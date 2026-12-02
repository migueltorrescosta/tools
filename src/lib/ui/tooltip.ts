/**
 * The name of an icon button, shown on hover or keyboard focus, as a Svelte action:
 * `use:tooltip={'Copy share link'}`. Ported from collective (web/src/lib/tooltip.ts).
 * It follows WCAG 1.4.13: it opens after TOOLTIP_DELAY ms, stays while the pointer is
 * over it, closes the same time after the pointer and the focus have left both, and
 * Escape closes it. A touch opens none. The button keeps its own aria-label, so a screen
 * reader doesn't hear the name twice. Never put anything here a person needs to read:
 * it is a label, not help (that is `Info`).
 */

export const TOOLTIP_DELAY = 300;

/** As wide as its label up to the cap, where a longer one wraps, whatever its parent sets. */
const STYLE =
	'position:fixed;z-index:60;box-sizing:border-box;width:max-content;max-width:min(16rem,calc(100vw - 1rem));padding:4px 8px;border-radius:var(--radius-sm);background:var(--text);color:var(--surface);font-size:var(--text-xs);line-height:1.3;white-space:normal;overflow-wrap:break-word;pointer-events:auto;';

export function tooltip(
	node: HTMLElement,
	text: string
): { update: (text: string) => void; destroy: () => void } {
	let label = text;
	let tip: HTMLElement | null = null;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let overButton = false;
	let overTip = false;
	let focused = false;

	function show(): void {
		// An empty label shows nothing, so a component can apply the action unconditionally.
		if (tip || !label) return;
		tip = document.createElement('div');
		tip.setAttribute('role', 'tooltip');
		tip.className = 'ui-tooltip';
		tip.style.cssText = STYLE;
		tip.textContent = label;
		tip.addEventListener('pointerenter', () => {
			overTip = true;
			settle();
		});
		tip.addEventListener('pointerleave', () => {
			overTip = false;
			settle();
		});
		// Inside a modal dialog, in the dialog: the top layer would cover a tip in the body.
		(node.closest('dialog') ?? document.body).append(tip);
		const r = node.getBoundingClientRect();
		const width = document.documentElement.clientWidth;
		tip.style.top = `${r.bottom + 4}px`;
		tip.style.left = `${Math.max(4, Math.min(r.left + r.width / 2 - tip.offsetWidth / 2, width - tip.offsetWidth - 4))}px`;
	}

	function hide(): void {
		tip?.remove();
		tip = null;
		// A removed tip sends no pointerleave.
		overTip = false;
	}

	/** Opens after the delay while hovered or focused; closes after it once neither. */
	function settle(): void {
		clearTimeout(timer);
		const want = overButton || overTip || focused;
		if (want === (tip !== null)) return;
		timer = setTimeout(want ? show : hide, TOOLTIP_DELAY);
	}

	const enter = (e: PointerEvent): void => {
		if (e.pointerType === 'touch') return;
		overButton = true;
		settle();
	};
	const leave = (e: PointerEvent): void => {
		if (e.pointerType === 'touch') return;
		overButton = false;
		settle();
	};
	const focus = (): void => {
		// A tap focuses a button too; only a keyboard focus opens one.
		if (!node.matches(':focus-visible')) return;
		focused = true;
		settle();
	};
	const blur = (): void => {
		focused = false;
		settle();
	};
	const key = (e: KeyboardEvent): void => {
		if (e.key !== 'Escape') return;
		clearTimeout(timer);
		hide();
	};

	node.addEventListener('pointerenter', enter);
	node.addEventListener('pointerleave', leave);
	node.addEventListener('focus', focus);
	node.addEventListener('blur', blur);
	document.addEventListener('keydown', key);

	return {
		update(next) {
			label = next;
			if (tip) tip.textContent = next;
		},
		destroy() {
			clearTimeout(timer);
			hide();
			node.removeEventListener('pointerenter', enter);
			node.removeEventListener('pointerleave', leave);
			node.removeEventListener('focus', focus);
			node.removeEventListener('blur', blur);
			document.removeEventListener('keydown', key);
		}
	};
}

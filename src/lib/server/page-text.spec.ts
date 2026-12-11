import { describe, expect, it } from 'vitest';
import { pageText } from './page-text';

describe('pageText', () => {
	it('keeps the text of <main> only, without scripts, styles, SVG or tags', () => {
		const html = `<header>Bar</header><main id="main"><h2>Token</h2><script>var x</script>
			<style>.a{}</style><svg><text>9</text></svg><p>A &amp; B&#39;s&nbsp;key</p></main><footer>F</footer>`;
		expect(pageText(html)).toBe("Token A & B's key");
	});

	it('keeps an entity it cannot decode as written', () => {
		expect(pageText('<main>a &#x110000; b</main>')).toBe('a &#x110000; b');
	});
});

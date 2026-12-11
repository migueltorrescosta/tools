/** Text from an HTML page's <main>, without scripts, styles, SVG, KaTeX's MathML or tags. */
export function pageText(html: string): string {
	const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ?? '';
	return decodeEntities(
		main
			.replace(/<(script|style|svg|math|template)\b[\s\S]*?<\/\1>/gi, ' ')
			.replace(/<!--[\s\S]*?-->/g, ' ')
			.replace(/<[^>]+>/g, ' ')
	)
		.replace(/\s+/g, ' ')
		.trim();
}

const ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: ' '
};

function decodeEntities(text: string): string {
	return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code: string) => {
		if (code[0] === '#') {
			const hex = code[1].toLowerCase() === 'x';
			const point = hex ? parseInt(code.slice(2), 16) : Number(code.slice(1));
			return point <= 0x10ffff ? String.fromCodePoint(point) : all;
		}
		return ENTITIES[code.toLowerCase()] ?? all;
	});
}

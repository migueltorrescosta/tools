/**
 * The short help an ⓘ opens (`Info`): a title, a sentence or three, an optional list, and
 * an optional link to the longer story (How it works, the blog). Each tool keeps its
 * topics in its own `help.ts`, so the texts sit in one place to review; `help.spec.ts`
 * holds every topic to the limits below.
 */
export interface InfoTopic {
	/** A noun phrase naming what it explains: "Inputs", "Bubble size". */
	title: string;
	/** One to three short sentences. */
	text: string[];
	/** A short list after the text, which introduces it. */
	points?: string[];
	/** Where the longer story is: `#how` (the page's How it works) or a full URL. */
	more?: { href: string; label: string };
}

/** The limits (docs/design.md, "Help"); a text over them belongs in How it works. */
export const INFO_LIMITS = {
	titleWords: 4,
	sentences: 3,
	points: 4,
	sentenceWords: 20,
	words: 45
} as const;

const words = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;

/** Sentences of a text: ends at . ! ? followed by a space or the end. */
const sentences = (s: string): string[] => s.split(/(?<=[.!?])\s+/).filter((x) => x.trim());

/** What breaks the limits, one line per problem; empty when the topic is fine. */
export function infoProblems(topic: InfoTopic): string[] {
	const out: string[] = [];
	const all = [...topic.text, ...(topic.points ?? [])];
	if (words(topic.title) > INFO_LIMITS.titleWords)
		out.push(`title over ${INFO_LIMITS.titleWords} words`);
	if (topic.text.length === 0) out.push('no text');
	const said = topic.text.flatMap(sentences);
	if (said.length > INFO_LIMITS.sentences) out.push(`${said.length} sentences`);
	if ((topic.points?.length ?? 0) > INFO_LIMITS.points) out.push(`${topic.points?.length} points`);
	for (const s of [...said, ...(topic.points ?? [])])
		if (words(s) > INFO_LIMITS.sentenceWords) out.push(`long sentence: "${s}"`);
	const total = all.reduce((n, s) => n + words(s), 0);
	if (total > INFO_LIMITS.words) out.push(`${total} words`);
	return out;
}
